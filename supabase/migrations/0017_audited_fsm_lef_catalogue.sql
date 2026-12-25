-- 0017_audited_fsm_lef_catalogue.sql
-- Replace previous unverified catalogue assumptions with the 9 audited LEF tracks:
-- STU (30), SMC (27), SMA (25), SV (26), SMP (33), SMI (25), SMIA (14), SPC (14), SVTU (14).

ALTER TABLE public.filieres
  ADD COLUMN IF NOT EXISTS overview_course_count INT,
  ADD COLUMN IF NOT EXISTS audit_status TEXT NOT NULL DEFAULT 'not_audited' CHECK (
    audit_status IN ('audited_visible', 'restricted_locked', 'not_audited', 'pending_verification')
  );

ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS instructor_name TEXT,
  ADD COLUMN IF NOT EXISTS audit_status TEXT NOT NULL DEFAULT 'not_audited' CHECK (
    audit_status IN ('audited_visible', 'restricted_locked', 'not_audited', 'pending_verification')
  ),
  ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS source_classification TEXT DEFAULT 'user_supplied_audited_catalogue',
  ADD COLUMN IF NOT EXISTS imported_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
DECLARE
  v_faculty_id UUID;
  v_filiere_id UUID;
  v_y1_id UUID;
  v_y2_id UUID;
  v_y3_id UUID;
  v_track RECORD;
BEGIN
  SELECT id INTO v_faculty_id FROM public.faculties WHERE code = 'FSM' LIMIT 1;

  -- Archive previous unverified non-LEF seed tracks without deleting student history
  UPDATE public.filieres
  SET is_archived = true, is_active = false
  WHERE faculty_id = v_faculty_id
    AND code NOT IN ('STU', 'SMC', 'SMA', 'SV', 'SMP', 'SMI', 'SMIA', 'SPC', 'SVTU');

  FOR v_track IN
    SELECT * FROM (VALUES
      ('STU',  'Sciences de la Terre et de l''Univers',                 30, 'audited_visible'),
      ('SMC',  'Sciences de la Matière Chimie',                         27, 'audited_visible'),
      ('SMA',  'Sciences Mathématiques et Applications',                25, 'audited_visible'),
      ('SV',   'Sciences de la Vie',                                    26, 'audited_visible'),
      ('SMP',  'Sciences de la Matière Physique',                       33, 'not_audited'),
      ('SMI',  'Sciences Mathématiques et Informatique',                25, 'audited_visible'),
      ('SMIA', 'Sciences Mathématiques – Informatique & Applications',  14, 'audited_visible'),
      ('SPC',  'Sciences de la Matière Physique/Chimie',                14, 'audited_visible'),
      ('SVTU', 'Sciences de la Vie et de la Terre et de l''Univers',    14, 'audited_visible')
    ) AS t(code, name, overview_count, audit_status)
  LOOP
    INSERT INTO public.filieres (
      faculty_id, code, name, overview_course_count, audit_status,
      is_active, is_archived, verification_status
    )
    VALUES (
      v_faculty_id, v_track.code, v_track.name, v_track.overview_count, v_track.audit_status,
      true, false, CASE WHEN v_track.audit_status = 'audited_visible' THEN 'verified' ELSE 'unverified' END
    )
    ON CONFLICT (faculty_id, code) DO UPDATE SET
      name = EXCLUDED.name,
      overview_course_count = EXCLUDED.overview_course_count,
      audit_status = EXCLUDED.audit_status,
      is_active = true,
      is_archived = false,
      verification_status = EXCLUDED.verification_status
    RETURNING id INTO v_filiere_id;

    -- S1-S2 for foundation tracks (SMIA, SPC, SVTU)
    IF v_track.code IN ('SMIA', 'SPC', 'SVTU') THEN
      INSERT INTO public.academic_years (filiere_id, name, year_order)
      VALUES (v_filiere_id, '1ère Année', 1)
      ON CONFLICT (filiere_id, year_order) DO UPDATE SET name = EXCLUDED.name
      RETURNING id INTO v_y1_id;

      INSERT INTO public.semesters (academic_year_id, name, semester_order)
      VALUES (v_y1_id, 'Semestre 1', 1), (v_y1_id, 'Semestre 2', 2)
      ON CONFLICT (academic_year_id, semester_order) DO UPDATE SET name = EXCLUDED.name;
    ELSE
      -- S3-S6 for specialisation tracks (STU, SMC, SMA, SV, SMP, SMI)
      INSERT INTO public.academic_years (filiere_id, name, year_order)
      VALUES (v_filiere_id, '2ème Année', 2)
      ON CONFLICT (filiere_id, year_order) DO UPDATE SET name = EXCLUDED.name
      RETURNING id INTO v_y2_id;

      INSERT INTO public.semesters (academic_year_id, name, semester_order)
      VALUES (v_y2_id, 'Semestre 3', 3), (v_y2_id, 'Semestre 4', 4)
      ON CONFLICT (academic_year_id, semester_order) DO UPDATE SET name = EXCLUDED.name;

      INSERT INTO public.academic_years (filiere_id, name, year_order)
      VALUES (v_filiere_id, '3ème Année', 3)
      ON CONFLICT (filiere_id, year_order) DO UPDATE SET name = EXCLUDED.name
      RETURNING id INTO v_y3_id;

      INSERT INTO public.semesters (academic_year_id, name, semester_order)
      VALUES (v_y3_id, 'Semestre 5', 5), (v_y3_id, 'Semestre 6', 6)
      ON CONFLICT (academic_year_id, semester_order) DO UPDATE SET name = EXCLUDED.name;
    END IF;
  END LOOP;
END $$;

-- 0008_seed_s1_s2_tronc_commun_filieres.sql
-- Seed the 9 S1/S2 Tronc Commun filières at Faculté des Sciences de Meknès (FSM)

DO $$
DECLARE
  v_faculty_id UUID;
  v_filiere_id UUID;
  v_y1_id UUID;
  v_filiere RECORD;
BEGIN
  SELECT id INTO v_faculty_id FROM public.faculties WHERE code = 'FSM' LIMIT 1;

  FOR v_filiere IN
    SELECT * FROM (VALUES
      ('STU', 'Sciences de la Terre et de l''Univers'),
      ('SMC', 'Sciences de la Matière Chimie'),
      ('SMA', 'Sciences Mathématiques et Applications'),
      ('SV', 'Sciences de la Vie'),
      ('SMP', 'Sciences de la Matière Physique'),
      ('SMI', 'Sciences Mathématiques et Informatique'),
      ('SMIA', 'Sciences Mathématiques - Informatique & Applications'),
      ('SMPC', 'Sciences de la Matière Physique/Chimie'),
      ('SVTU', 'Sciences de la Vie et de la Terre et de l''Univers')
    ) AS t(code, name)
  LOOP
    INSERT INTO public.filieres (faculty_id, code, name, is_active)
    VALUES (v_faculty_id, v_filiere.code, v_filiere.name, true)
    ON CONFLICT (faculty_id, code) DO UPDATE
      SET name = EXCLUDED.name, is_active = true
    RETURNING id INTO v_filiere_id;

    INSERT INTO public.academic_years (filiere_id, name, year_order)
    VALUES (v_filiere_id, '1ère Année', 1)
    ON CONFLICT (filiere_id, year_order) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_y1_id;

    INSERT INTO public.semesters (academic_year_id, name, semester_order)
    VALUES
      (v_y1_id, 'Semestre 1', 1),
      (v_y1_id, 'Semestre 2', 2)
    ON CONFLICT (academic_year_id, semester_order) DO UPDATE SET name = EXCLUDED.name;
  END LOOP;
END $$;

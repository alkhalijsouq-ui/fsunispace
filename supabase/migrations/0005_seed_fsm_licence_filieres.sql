-- 0005_seed_fsm_licence_filieres.sql
-- Seed the 10 official Licence – Filières accréditées at Faculté des Sciences de Meknès (FSM)
-- along with 3 Academic Years and Semestre 1 to Semestre 6 for each filière.

DO $$
DECLARE
  v_faculty_id UUID;
  v_filiere_id UUID;
  v_y1_id UUID;
  v_y2_id UUID;
  v_y3_id UUID;
  v_filiere RECORD;
BEGIN
  -- Ensure FSM faculty exists
  INSERT INTO public.faculties (name, code, city, country)
  VALUES ('Faculté des Sciences de Meknès', 'FSM', 'Meknès', 'Morocco')
  ON CONFLICT (code) DO NOTHING;

  SELECT id INTO v_faculty_id FROM public.faculties WHERE code = 'FSM' LIMIT 1;

  -- Insert the 10 official Licence filières
  FOR v_filiere IN
    SELECT * FROM (VALUES
      ('BCPH', 'Biologie Cellulaire et Physiologie Humaine'),
      ('COBO', 'Chimie Organique et Bioorganique'),
      ('CPAE', 'Chimie Physique Appliquée et Environnement'),
      ('DIG', 'Digitalisation'),
      ('ES', 'Électronique et Systèmes'),
      ('GINF', 'Génie Informatique'),
      ('GEO ING', 'Géosciences et Géologie de l’Ingénieur'),
      ('HYD', 'Hydrologie & Hydrogéologie'),
      ('ME', 'Matériaux et Énergétique'),
      ('MA', 'Mathématiques et Applications')
    ) AS t(code, name)
  LOOP
    INSERT INTO public.filieres (faculty_id, code, name, is_active)
    VALUES (v_faculty_id, v_filiere.code, v_filiere.name, true)
    ON CONFLICT (faculty_id, code) DO UPDATE
      SET name = EXCLUDED.name, is_active = true
    RETURNING id INTO v_filiere_id;

    -- 1ère Année (Semestre 1, Semestre 2)
    INSERT INTO public.academic_years (filiere_id, name, year_order)
    VALUES (v_filiere_id, '1ère Année', 1)
    ON CONFLICT (filiere_id, year_order) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_y1_id;

    INSERT INTO public.semesters (academic_year_id, name, semester_order)
    VALUES
      (v_y1_id, 'Semestre 1', 1),
      (v_y1_id, 'Semestre 2', 2)
    ON CONFLICT (academic_year_id, semester_order) DO UPDATE SET name = EXCLUDED.name;

    -- 2ème Année (Semestre 3, Semestre 4)
    INSERT INTO public.academic_years (filiere_id, name, year_order)
    VALUES (v_filiere_id, '2ème Année', 2)
    ON CONFLICT (filiere_id, year_order) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_y2_id;

    INSERT INTO public.semesters (academic_year_id, name, semester_order)
    VALUES
      (v_y2_id, 'Semestre 3', 3),
      (v_y2_id, 'Semestre 4', 4)
    ON CONFLICT (academic_year_id, semester_order) DO UPDATE SET name = EXCLUDED.name;

    -- 3ème Année (Semestre 5, Semestre 6)
    INSERT INTO public.academic_years (filiere_id, name, year_order)
    VALUES (v_filiere_id, '3ème Année', 3)
    ON CONFLICT (filiere_id, year_order) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_y3_id;

    INSERT INTO public.semesters (academic_year_id, name, semester_order)
    VALUES
      (v_y3_id, 'Semestre 5', 5),
      (v_y3_id, 'Semestre 6', 6)
    ON CONFLICT (academic_year_id, semester_order) DO UPDATE SET name = EXCLUDED.name;
  END LOOP;
END $$;

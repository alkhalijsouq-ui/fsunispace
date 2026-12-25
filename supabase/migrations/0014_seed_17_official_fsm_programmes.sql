-- 0014_seed_17_official_fsm_programmes.sql
-- Register all 17 official FSM undergraduate programmes (13 Regular Licence + 4 Parcours d'Excellence)
-- with S1-S6 structure and official source URLs.
-- Programmes without verified module lists are explicitly marked completeness_status = 'incomplete'.

DO $$
DECLARE
  v_faculty_id UUID;
  v_filiere_id UUID;
  v_y1_id UUID;
  v_y2_id UUID;
  v_y3_id UUID;
  v_prog RECORD;
BEGIN
  SELECT id INTO v_faculty_id FROM public.faculties WHERE code = 'FSM' LIMIT 1;

  FOR v_prog IN
    SELECT * FROM (VALUES
      -- 13 Regular Licence Programmes
      ('MA', 'Mathématiques et Applications', 'licence', 'Mathématiques', 'https://www.fs-umi.ac.ma/index.php/licence-mathematiques-et-applications/'),
      ('GINF', 'Génie Informatique', 'licence', 'Informatique', 'https://www.fs-umi.ac.ma/index.php/licence-genie-informatique/'),
      ('DIG', 'Digitalisation', 'licence', 'Informatique', 'https://www.fs-umi.ac.ma/index.php/licence-digitalisation/'),
      ('RM', 'Ressources Minérales', 'licence', 'Géologie', 'https://www.fs-umi.ac.ma/index.php/licence/'),
      ('GEO ING', 'Géosciences et Géologie de l''Ingénieur', 'licence', 'Géologie', 'https://www.fs-umi.ac.ma/index.php/licence-geosciences-et-geologie-de-lingenieur/'),
      ('HYD', 'Hydrologie & Hydrogéologie', 'licence', 'Géologie', 'https://www.fs-umi.ac.ma/index.php/licence-hydrologie-hydrogeologie/'),
      ('BCPH', 'Biologie Cellulaire et Physiologie Humaine', 'licence', 'Biologie', 'https://www.fs-umi.ac.ma/index.php/licence-biologie-cellulaire-et-physiologie-humaine/'),
      ('PVP', 'Protection et Valorisation des Plantes', 'licence', 'Biologie', 'https://www.fs-umi.ac.ma/index.php/licence/'),
      ('SGM', 'Science et Génie des Matériaux', 'licence', 'Chimie / Physique', 'https://www.fs-umi.ac.ma/index.php/licence/'),
      ('CPAE', 'Chimie Physique Appliquée et Environnement', 'licence', 'Chimie', 'https://www.fs-umi.ac.ma/index.php/licence-chimie-physique-appliquee-et-environnement/'),
      ('COBO', 'Chimie Organique et Bio-organique', 'licence', 'Chimie', 'https://www.fs-umi.ac.ma/index.php/licence-chimie-organique-et-bioorganique/'),
      ('ES', 'Électronique et Systèmes', 'licence', 'Physique', 'https://www.fs-umi.ac.ma/index.php/licence-electronique-et-systemes/'),
      ('ME', 'Matériaux et Énergétique', 'licence', 'Physique', 'https://www.fs-umi.ac.ma/index.php/licence-materiaux-et-energetique/'),

      -- 4 Licence Parcours d'Excellence
      ('SDIA', 'Sciences des Données et Intelligence Artificielle', 'excellence', 'Informatique / Mathématiques', 'https://www.fs-umi.ac.ma/index.php/licence/'),
      ('ISOC', 'Intelligence et Sécurité des Objets Connectés', 'excellence', 'Informatique / Physique', 'https://www.fs-umi.ac.ma/index.php/licence/'),
      ('SIRO', 'Systèmes Intelligents et Recherche Opérationnelle', 'excellence', 'Mathématiques / Informatique', 'https://www.fs-umi.ac.ma/index.php/licence/'),
      ('CMPI', 'Chimie des Matériaux et des Procédés Industriels', 'excellence', 'Chimie', 'https://www.fs-umi.ac.ma/index.php/licence/')
    ) AS t(code, name, programme_type, department, source_url)
  LOOP
    INSERT INTO public.filieres (
      faculty_id, code, name, programme_type, department, source_url,
      completeness_status, verification_status, is_active
    )
    VALUES (
      v_faculty_id, v_prog.code, v_prog.name, v_prog.programme_type, v_prog.department,
      v_prog.source_url, 'incomplete', 'unverified', true
    )
    ON CONFLICT (faculty_id, code) DO UPDATE SET
      name = EXCLUDED.name,
      programme_type = EXCLUDED.programme_type,
      department = EXCLUDED.department,
      source_url = EXCLUDED.source_url,
      is_active = true
    RETURNING id INTO v_filiere_id;

    -- Ensure S1-S6 exist for every programme
    INSERT INTO public.academic_years (filiere_id, name, year_order)
    VALUES (v_filiere_id, '1ère Année', 1)
    ON CONFLICT (filiere_id, year_order) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_y1_id;

    INSERT INTO public.semesters (academic_year_id, name, semester_order)
    VALUES (v_y1_id, 'Semestre 1', 1), (v_y1_id, 'Semestre 2', 2)
    ON CONFLICT (academic_year_id, semester_order) DO UPDATE SET name = EXCLUDED.name;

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
  END LOOP;
END $$;

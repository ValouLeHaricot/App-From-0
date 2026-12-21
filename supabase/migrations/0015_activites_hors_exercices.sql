-- Les activites (course, natation, randonnee, equitation, ski) ne sont plus proposees comme exercices de muscu.
update public.exercices set archive = true
  where source_id in ('fr-course', 'fr-natation', 'fr-randonnee', 'fr-equitation', 'fr-ski');

-- Generated from data/python-course.ts by lib/course-catalogue.test.ts. Do not edit by hand:
-- run `npm run db:catalogue` after changing the course outline, lessons, exercises or labs.

insert into public.course_nodes (id, course_slug, module_slug, node_type, position, is_published)
values
  ('introduction-to-python/introduction-to-programming', 'python', 'introduction-to-python', 'lesson', 0, true),
  ('introduction-to-python/setting-up-your-python-environment', 'python', 'introduction-to-python', 'lesson', 1, true),
  ('introduction-to-python/your-first-python-program', 'python', 'introduction-to-python', 'lesson', 2, true),
  ('python-fundamentals/variables-and-data-types', 'python', 'python-fundamentals', 'lesson', 3, true),
  ('python-fundamentals/variables-and-data-types/exercise', 'python', 'python-fundamentals', 'exercise', 4, true),
  ('python-fundamentals/operators-and-expressions', 'python', 'python-fundamentals', 'lesson', 5, true),
  ('python-fundamentals/operators-and-expressions/exercise', 'python', 'python-fundamentals', 'exercise', 6, true),
  ('python-fundamentals/strings', 'python', 'python-fundamentals', 'lesson', 7, true),
  ('python-fundamentals/strings/exercise', 'python', 'python-fundamentals', 'exercise', 8, true),
  ('python-fundamentals/input-and-output', 'python', 'python-fundamentals', 'lesson', 9, true),
  ('python-fundamentals/input-and-output/exercise', 'python', 'python-fundamentals', 'exercise', 10, true),
  ('python-fundamentals/lab', 'python', 'python-fundamentals', 'lab', 11, false),
  ('data-structures/lists', 'python', 'data-structures', 'lesson', 12, true),
  ('data-structures/lists/exercise', 'python', 'data-structures', 'exercise', 13, true),
  ('data-structures/tuples', 'python', 'data-structures', 'lesson', 14, true),
  ('data-structures/tuples/exercise', 'python', 'data-structures', 'exercise', 15, true),
  ('data-structures/dictionaries', 'python', 'data-structures', 'lesson', 16, true),
  ('data-structures/dictionaries/exercise', 'python', 'data-structures', 'exercise', 17, true),
  ('data-structures/sets', 'python', 'data-structures', 'lesson', 18, true),
  ('data-structures/sets/exercise', 'python', 'data-structures', 'exercise', 19, true),
  ('data-structures/lab', 'python', 'data-structures', 'lab', 20, false),
  ('control-flow/conditional-statements', 'python', 'control-flow', 'lesson', 21, true),
  ('control-flow/conditional-statements/exercise', 'python', 'control-flow', 'exercise', 22, true),
  ('control-flow/for-loops', 'python', 'control-flow', 'lesson', 23, true),
  ('control-flow/for-loops/exercise', 'python', 'control-flow', 'exercise', 24, true),
  ('control-flow/while-loops', 'python', 'control-flow', 'lesson', 25, true),
  ('control-flow/while-loops/exercise', 'python', 'control-flow', 'exercise', 26, true),
  ('control-flow/lab', 'python', 'control-flow', 'lab', 27, false),
  ('functions/introduction-to-functions', 'python', 'functions', 'lesson', 28, true),
  ('functions/introduction-to-functions/exercise', 'python', 'functions', 'exercise', 29, true),
  ('functions/function-arguments', 'python', 'functions', 'lesson', 30, true),
  ('functions/function-arguments/exercise', 'python', 'functions', 'exercise', 31, true),
  ('functions/return-values', 'python', 'functions', 'lesson', 32, true),
  ('functions/return-values/exercise', 'python', 'functions', 'exercise', 33, true),
  ('functions/lab', 'python', 'functions', 'lab', 34, false),
  ('scientific-python/introduction-to-numpy', 'python', 'scientific-python', 'lesson', 35, true),
  ('scientific-python/introduction-to-numpy/exercise', 'python', 'scientific-python', 'exercise', 36, true),
  ('scientific-python/numpy-arrays', 'python', 'scientific-python', 'lesson', 37, true),
  ('scientific-python/numpy-arrays/exercise', 'python', 'scientific-python', 'exercise', 38, true),
  ('scientific-python/array-operations', 'python', 'scientific-python', 'lesson', 39, true),
  ('scientific-python/array-operations/exercise', 'python', 'scientific-python', 'exercise', 40, true),
  ('scientific-python/introduction-to-matplotlib', 'python', 'scientific-python', 'lesson', 41, true),
  ('scientific-python/introduction-to-matplotlib/exercise', 'python', 'scientific-python', 'exercise', 42, true),
  ('scientific-python/lab', 'python', 'scientific-python', 'lab', 43, false),
  ('computational-materials-science/representing-materials-data', 'python', 'computational-materials-science', 'lesson', 44, true),
  ('computational-materials-science/representing-materials-data/exercise', 'python', 'computational-materials-science', 'exercise', 45, true),
  ('computational-materials-science/working-with-scientific-data', 'python', 'computational-materials-science', 'lesson', 46, true),
  ('computational-materials-science/working-with-scientific-data/exercise', 'python', 'computational-materials-science', 'exercise', 47, true),
  ('computational-materials-science/visualizing-materials-properties', 'python', 'computational-materials-science', 'lesson', 48, true),
  ('computational-materials-science/visualizing-materials-properties/exercise', 'python', 'computational-materials-science', 'exercise', 49, true),
  ('computational-materials-science/lab', 'python', 'computational-materials-science', 'lab', 50, false)
on conflict (id) do update set
  course_slug = excluded.course_slug,
  module_slug = excluded.module_slug,
  node_type = excluded.node_type,
  position = excluded.position,
  is_published = excluded.is_published,
  updated_at = now()
where (course_nodes.course_slug, course_nodes.module_slug, course_nodes.node_type, course_nodes.position, course_nodes.is_published)
  is distinct from (excluded.course_slug, excluded.module_slug, excluded.node_type, excluded.position, excluded.is_published);

update public.course_nodes
set is_published = false, updated_at = now()
where course_slug = 'python'
  and is_published
  and id not in ('introduction-to-python/introduction-to-programming', 'introduction-to-python/setting-up-your-python-environment', 'introduction-to-python/your-first-python-program', 'python-fundamentals/variables-and-data-types', 'python-fundamentals/variables-and-data-types/exercise', 'python-fundamentals/operators-and-expressions', 'python-fundamentals/operators-and-expressions/exercise', 'python-fundamentals/strings', 'python-fundamentals/strings/exercise', 'python-fundamentals/input-and-output', 'python-fundamentals/input-and-output/exercise', 'python-fundamentals/lab', 'data-structures/lists', 'data-structures/lists/exercise', 'data-structures/tuples', 'data-structures/tuples/exercise', 'data-structures/dictionaries', 'data-structures/dictionaries/exercise', 'data-structures/sets', 'data-structures/sets/exercise', 'data-structures/lab', 'control-flow/conditional-statements', 'control-flow/conditional-statements/exercise', 'control-flow/for-loops', 'control-flow/for-loops/exercise', 'control-flow/while-loops', 'control-flow/while-loops/exercise', 'control-flow/lab', 'functions/introduction-to-functions', 'functions/introduction-to-functions/exercise', 'functions/function-arguments', 'functions/function-arguments/exercise', 'functions/return-values', 'functions/return-values/exercise', 'functions/lab', 'scientific-python/introduction-to-numpy', 'scientific-python/introduction-to-numpy/exercise', 'scientific-python/numpy-arrays', 'scientific-python/numpy-arrays/exercise', 'scientific-python/array-operations', 'scientific-python/array-operations/exercise', 'scientific-python/introduction-to-matplotlib', 'scientific-python/introduction-to-matplotlib/exercise', 'scientific-python/lab', 'computational-materials-science/representing-materials-data', 'computational-materials-science/representing-materials-data/exercise', 'computational-materials-science/working-with-scientific-data', 'computational-materials-science/working-with-scientific-data/exercise', 'computational-materials-science/visualizing-materials-properties', 'computational-materials-science/visualizing-materials-properties/exercise', 'computational-materials-science/lab');

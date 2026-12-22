import React from 'react';

export function recordOptions(items) {
  return items.map((item) => (
    <option key={item._id} value={item._id}>
      {item.name}
      {item.username && ` (@${item.username})`}
      {item.archived && ' (archived)'}
      {item.inactive && ' (inactive)'}
    </option>
  ));
}

export function filterRecords(data, list, filters) {
  const { search = '', status, course, instructor, from, to } = filters;
  const query = search.trim().toLowerCase();
  const msPerMinute = 60000;
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * msPerMinute)
    .toISOString()
    .slice(0, 10);
  const courses = new Map(data.courses.map((item) => [item._id, item]));
  const instructors = new Map(data.instructors.map((item) => [item._id, item]));
  const matches = (...fields) => fields.join(' ').toLowerCase().includes(query);
  if (list === 'lectures') {
    return data.lectures
      .map((item) => ({
        ...item,
        subject: courses.get(item.course),
        teacher: instructors.get(item.instructor),
      }))
      .filter(
        (item) =>
          (!course || item.course === course) &&
          (!instructor || item.instructor === instructor) &&
          (!from || item.date >= from) &&
          (!to || item.date <= to) &&
          (!status ||
            (status === 'Past' ? item.date < today : item.date >= today)) &&
          matches(
            item.subject?.name,
            item.teacher?.name,
            item.teacher?.username,
            item.date,
          ),
      );
  }
  return data[list].filter((item) => {
    const disabled = item.archived || item.inactive;
    return (
      (!status || (status === 'Active' ? !disabled : disabled)) &&
      matches(item.name, item.level, item.description, item.username)
    );
  });
}

export default function AdminFilters({ list, data, filters, setFilters }) {
  function field(name) {
    return {
      value: filters[name] || '',
      onChange: (event) =>
        setFilters({ ...filters, [name]: event.target.value }),
    };
  }
  const lectures = list === 'lectures';
  const statuses = lectures
    ? ['Today and upcoming', 'Past']
    : ['Active', list === 'courses' ? 'Archived' : 'Inactive'];
  return (
    <section
      className="panel grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="Filters"
    >
      <label className="sm:col-span-2">
        Search {list}
        <input
          type="search"
          {...field('search')}
          placeholder={
            {
              lectures: 'Course, instructor or date',
              courses: 'Name, level or description',
              instructors: 'Name or username',
            }[list]
          }
        />
      </label>
      <label>
        Status
        <select {...field('status')}>
          <option value="">All</option>
          {statuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="self-end py-2 text-sm font-medium text-blue-700 hover:underline"
        onClick={() => setFilters({})}
      >
        Clear filters
      </button>
      {lectures && (
        <>
          <label>
            Course
            <select {...field('course')}>
              <option value="">All courses</option>
              {recordOptions(data.courses)}
            </select>
          </label>
          <label>
            Instructor
            <select {...field('instructor')}>
              <option value="">All instructors</option>
              {recordOptions(data.instructors)}
            </select>
          </label>
          <label>
            From
            <input type="date" {...field('from')} />
          </label>
          <label>
            Through
            <input type="date" {...field('to')} />
          </label>
          {filters.from && filters.to && filters.from > filters.to && (
            <p className="col-span-full text-sm text-red-700" role="alert">
              The end date must be on or after the start date.
            </p>
          )}
        </>
      )}
    </section>
  );
}

import React, { useState } from 'react';

import { request } from '../utils/apiWrapper';

function Admin({ data, setData, token }) {
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Courses');
  const { instructors, courses, lectures } = data;

  async function save(event, path, list) {
    event.preventDefault();
    const form = event.currentTarget;
    setError('');

    try {
      const item = await request(
        path,
        Object.fromEntries(new FormData(form)),
        token,
      );
      setData((current) => ({ ...current, [list]: [...current[list], item] }));
      form.reset();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function refreshCourses() {
    setError('');
    try {
      setData(await request('/admin', null, token));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <>
      <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
        {['Courses', 'Lectures', 'Instructors'].map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            className={
              tab === name
                ? 'button'
                : 'rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50'
            }
            onClick={() => {
              setTab(name);
              setError('');
            }}
          >
            {name}
          </button>
        ))}
      </nav>

      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <div hidden={tab !== 'Courses'}>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <section className="panel space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h2>Courses</h2>
              <button className="button" type="button" onClick={refreshCourses}>
                Refresh courses
              </button>
            </div>
            {courses.length === 0 && <p>No courses yet.</p>}
            {courses.map((course) => (
              <section
                className="space-y-2 border-t border-slate-200 pt-4"
                key={course._id}
              >
                <h3 className="font-semibold">{course.name}</h3>
                <p className="break-words text-sm text-slate-600">
                  {course.level} — {course.description}
                </p>
                <img
                  className="rounded-md"
                  src={course.image}
                  alt={course.name}
                  width="120"
                />
              </section>
            ))}
          </section>
          <section className="panel">
            <h2>Add a course</h2>
            <form
              className="space-y-4"
              onSubmit={(event) => save(event, '/courses', 'courses')}
            >
              <p>
                <label>
                  Name <input name="name" required />
                </label>
              </p>
              <p>
                <label>
                  Level <input name="level" required />
                </label>
              </p>
              <p>
                <label>
                  Description <textarea name="description" required />
                </label>
              </p>
              <p>
                <label>
                  Image URL <input type="url" name="image" required />
                </label>
              </p>
              <button className="button" type="submit">
                Add course
              </button>
            </form>
          </section>
        </div>
      </div>

      <div hidden={tab !== 'Lectures'}>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <section className="panel">
            <h2>Scheduled lectures</h2>
            {lectures.length === 0 ? (
              <p>No lectures scheduled.</p>
            ) : (
              <ul className="divide-y divide-slate-200 text-sm">
                {lectures.map((lecture) => (
                  <li className="space-y-1 py-2" key={lecture._id}>
                    <p className="font-medium">
                      {
                        courses.find((course) => course._id === lecture.course)
                          ?.name
                      }
                    </p>
                    <p>
                      {lecture.date} —{' '}
                      {
                        instructors.find(
                          (instructor) => instructor._id === lecture.instructor,
                        )?.name
                      }
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {courses.length > 0 ? (
            <section className="panel">
              <h2>Assign a lecture</h2>
              <form
                className="space-y-4"
                onSubmit={(event) => save(event, '/lectures', 'lectures')}
              >
                <p>
                  <label>
                    Course{' '}
                    <select name="course" required defaultValue="">
                      <option value="">Select a course</option>
                      {courses.map((course) => (
                        <option key={course._id} value={course._id}>
                          {course.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </p>
                <p>
                  <label>
                    Instructor{' '}
                    <select name="instructor" required defaultValue="">
                      <option value="">Select an instructor</option>
                      {instructors.map((instructor) => (
                        <option key={instructor._id} value={instructor._id}>
                          {instructor.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </p>
                <p>
                  <label>
                    Date <input type="date" name="date" required />
                  </label>
                </p>
                <button className="button" type="submit">
                  Assign lecture
                </button>
              </form>
            </section>
          ) : (
            <p>Add a course before assigning a lecture.</p>
          )}
        </div>
      </div>

      <div hidden={tab !== 'Instructors'}>
        <section className="panel">
          <h2>Instructors</h2>
          <ul className="list-disc space-y-1 pl-5">
            {instructors.map((instructor) => (
              <li key={instructor._id}>{instructor.name}</li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

export default Admin;

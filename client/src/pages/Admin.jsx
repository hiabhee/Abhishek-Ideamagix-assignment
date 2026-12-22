import React, { useState, useRef } from 'react';

import { request } from '../utils/apiWrapper';

import AdminEditor from './AdminEditor';
import AdminFilters, { filterRecords } from './AdminFilters';

function Admin({ data, setData, token }) {
  const [list, setList] = useState('courses');
  const [filters, setFilters] = useState({});
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const editor = useRef(null);
  const lectures = list === 'lectures';
  const courses = list === 'courses';
  const records = filterRecords(data, list, filters);

  function resetEditor() {
    setEditing(null);
    setError('');
  }

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function updateList(item, remove = false) {
    setData((current) => {
      const items = current[list].filter((entry) => entry._id !== item._id);
      if (!remove) {
        items.push(item);
      }
      const key = lectures ? 'date' : 'name';
      items.sort((a, b) => a[key].localeCompare(b[key]));
      return { ...current, [list]: items };
    });
  }

  function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    run(async () => {
      const path = editing ? `/${list}/${editing._id}` : `/${list}`;
      const item = await request(path, fields, token, editing ? 'put' : 'post');
      updateList(item);
      if (!editing) {
        form.reset();
      }
      resetEditor();
      setFilters({});
    });
  }

  function changeStatus(item, action) {
    const field = courses ? 'archived' : 'inactive';
    const name = lectures
      ? `${item.subject?.name} on ${item.date} with ${item.teacher?.name}`
      : item.name;
    const warning = courses
      ? 'Existing lectures stay on the schedule.'
      : 'The instructor will be signed out. Existing lectures stay on the schedule.';
    if (
      (lectures || !item[field]) &&
      !window.confirm(`${action} ${name}?${lectures ? '' : ` ${warning}`}`)
    ) {
      return;
    }
    run(async () => {
      const result = await request(
        `/${list}/${item._id}`,
        lectures ? null : { [field]: !item[field] },
        token,
        lectures ? 'delete' : 'patch',
      );
      updateList(lectures ? item : result, lectures);
      if (editing?._id === item._id) {
        resetEditor();
      }
    });
  }

  return (
    <>
      <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
        {['Courses', 'Lectures', 'Instructors'].map((name) => {
          const active = list === name.toLowerCase();
          return (
            <button
              key={name}
              type="button"
              disabled={busy}
              aria-pressed={active}
              className={
                active
                  ? 'button'
                  : 'rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50'
              }
              onClick={() => {
                if (!active) {
                  resetEditor();
                  setFilters({});
                  setList(name.toLowerCase());
                }
              }}
            >
              {name}
            </button>
          );
        })}
      </nav>
      <AdminFilters
        list={list}
        filters={filters}
        setFilters={setFilters}
        data={data}
      />
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="grid items-start gap-5 md:grid-cols-2">
        <section className="panel min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2>
              {
                {
                  lectures: 'Scheduled lectures',
                  courses: 'Courses',
                  instructors: 'Instructors',
                }[list]
              }{' '}
              <span className="text-sm font-normal text-slate-500">
                ({records.length} of {data[list].length})
              </span>
            </h2>
            <button
              type="button"
              disabled={busy}
              className="text-sm text-blue-700 hover:underline"
              onClick={() =>
                run(async () => {
                  setData(await request('/admin', null, token));
                  resetEditor();
                })
              }
            >
              Refresh {list}
            </button>
          </div>
          {!records.length && (
            <p>
              {data[list].length ? `No matching ${list}.` : `No ${list} yet.`}
            </p>
          )}
          <ul className="divide-y divide-slate-200 text-sm">
            {records.map((item) => {
              const action = {
                lectures: 'Delete',
                courses: item.archived ? 'Restore' : 'Archive',
                instructors: item.inactive ? 'Reactivate' : 'Deactivate',
              }[list];
              const status = courses ? 'Archived' : 'Inactive';
              const disabled = lectures
                ? item.subject?.archived || item.teacher?.inactive
                : item.archived || item.inactive;
              return (
                <li key={item._id} className="space-y-2 break-words py-4">
                  <h3 className="font-semibold">
                    {lectures ? item.subject?.name : item.name}
                  </h3>
                  {courses && (
                    <div className="flex items-start gap-3">
                      <img
                        className="w-20 rounded-md"
                        src={item.image}
                        alt={item.name}
                      />
                      <p className="min-w-0 text-slate-600">
                        {item.level} — {item.description}
                      </p>
                    </div>
                  )}
                  {lectures && (
                    <p>
                      {item.date} — {item.teacher?.name} (@
                      {item.teacher?.username})
                    </p>
                  )}
                  {list === 'instructors' && <p>@{item.username}</p>}
                  {disabled && (
                    <p className="font-medium text-amber-800">
                      {lectures
                        ? [
                            item.subject?.archived && 'Archived course',
                            item.teacher?.inactive && 'Inactive instructor',
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : status}
                    </p>
                  )}
                  <div className="flex gap-4 font-medium">
                    <button
                      disabled={busy}
                      type="button"
                      className="text-blue-700 hover:underline"
                      onClick={() => {
                        setEditing(item);
                        setError('');
                        editor.current.focus();
                      }}
                    >
                      Edit
                    </button>
                    <button
                      disabled={busy}
                      type="button"
                      className={
                        disabled && !lectures
                          ? 'text-blue-700 hover:underline'
                          : 'text-red-700 hover:underline'
                      }
                      onClick={() => changeStatus(item, action)}
                    >
                      {action}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        <AdminEditor
          list={list}
          data={data}
          editing={editing}
          save={save}
          cancel={resetEditor}
          busy={busy}
          editor={editor}
        />
      </div>
    </>
  );
}
export default Admin;

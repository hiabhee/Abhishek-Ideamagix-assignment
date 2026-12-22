import React from 'react';

import { recordOptions } from './AdminFilters';

export default function AdminEditor({
  list,
  data,
  editing,
  save,
  cancel,
  busy,
  editor,
}) {
  const courses = data.courses.filter((item) => !item.archived);
  const instructors = data.instructors.filter((item) => !item.inactive);
  const lecture = list === 'lectures';
  const subject = list.replace(/s$/, '');
  const action = lecture ? 'Assign' : 'Add';
  const unavailable = lecture && (!courses.length || !instructors.length);
  return (
    <section className="panel">
      <h2 ref={editor} tabIndex={-1}>
        {editing
          ? `Edit ${subject}`
          : `${action} ${list === 'instructors' ? 'an' : 'a'} ${subject}`}
      </h2>
      <form key={editing?._id || list} onSubmit={save}>
        <fieldset disabled={busy} className="space-y-4">
          {!lecture && (
            <label>
              Name
              <input required name="name" defaultValue={editing?.name} />
            </label>
          )}
          {list === 'courses' && (
            <>
              <label>
                Level
                <input required name="level" defaultValue={editing?.level} />
              </label>
              <label>
                Description
                <textarea
                  required
                  name="description"
                  defaultValue={editing?.description}
                />
              </label>
              <label>
                Image URL
                <input
                  required
                  type="url"
                  name="image"
                  defaultValue={editing?.image}
                />
              </label>
            </>
          )}
          {list === 'instructors' && (
            <>
              <label>
                Username
                <input
                  required
                  name="username"
                  autoComplete="off"
                  defaultValue={editing?.username}
                />
              </label>
              <label>
                {editing ? 'New password (optional)' : 'Password'}
                <input
                  name="password"
                  type="password"
                  required={!editing}
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
              <p className="text-sm text-slate-600">
                Use at least 8 characters.{' '}
                {editing && 'Leave blank to keep the current password.'}
              </p>
            </>
          )}
          {lecture && (
            <>
              {unavailable && (
                <p>
                  Scheduling requires an active course and an active instructor.
                </p>
              )}
              {editing &&
                (editing.subject?.archived || editing.teacher?.inactive) && (
                  <p className="text-sm text-amber-800">
                    Choose active replacements for archived courses or inactive
                    instructors before saving.
                  </p>
                )}
              <label>
                Course
                <select
                  required
                  name="course"
                  defaultValue={
                    editing?.subject?.archived ? '' : editing?.course || ''
                  }
                >
                  <option value="">Select a course</option>
                  {recordOptions(courses)}
                </select>
              </label>
              <label>
                Instructor
                <select
                  required
                  name="instructor"
                  defaultValue={
                    editing?.teacher?.inactive ? '' : editing?.instructor || ''
                  }
                >
                  <option value="">Select an instructor</option>
                  {recordOptions(instructors)}
                </select>
              </label>
              <label>
                Date
                <input
                  required
                  type="date"
                  name="date"
                  defaultValue={editing?.date}
                />
              </label>
            </>
          )}
          <div className="flex items-center gap-4">
            <button
              disabled={unavailable}
              className="button disabled:opacity-50"
              type="submit"
            >
              {editing ? 'Save changes' : `${action} ${subject}`}
            </button>
            {editing && (
              <button type="button" className="text-sm" onClick={cancel}>
                Cancel
              </button>
            )}
          </div>
        </fieldset>
      </form>
    </section>
  );
}

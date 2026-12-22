/* eslint-env jest */
import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';

import Admin from './Admin';
import { filterRecords } from './AdminFilters';

const data = {
  courses: [
    { _id: 'c', name: 'Math', archived: true },
    { _id: 'd', name: 'Science' },
  ],
  instructors: [
    { _id: 'i', name: 'Alex', username: 'alex', inactive: true },
    { _id: 'j', name: 'Sam', username: 'sam' },
  ],
  lectures: [{ _id: 'l', course: 'c', instructor: 'i', date: '2020-01-01' }],
};

test('combines search, status, assignments and inclusive dates', () => {
  const filters = {
    search: 'MATH',
    course: 'c',
    instructor: 'i',
    status: 'Past',
    from: '2020-01-01',
    to: '2020-01-01',
  };
  expect(filterRecords(data, 'lectures', filters)).toHaveLength(1);
  for (const change of [
    { course: 'd' },
    { instructor: 'j' },
    { from: '2020-01-02' },
    { to: '2019-12-31' },
    { status: 'Today and upcoming' },
    { search: 'Sam' },
  ]) {
    expect(
      filterRecords(data, 'lectures', { ...filters, ...change }),
    ).toHaveLength(0);
  }
  expect(filterRecords(data, 'courses', { status: 'Active' })).toEqual([
    data.courses[1],
  ]);
  expect(filterRecords(data, 'instructors', { status: 'Inactive' })).toEqual([
    data.instructors[0],
  ]);
});

test('shows historical assignments but excludes unavailable options from the editor', () => {
  const root = document.createElement('div');
  document.body.appendChild(root);
  act(() => {
    ReactDOM.render(<Admin data={data} />, root);
  });
  function click(text) {
    const target = Array.from(root.querySelectorAll('button')).find(
      (button) => button.textContent === text,
    );
    act(() => target.click());
  }
  click('Edit');
  expect(root.querySelector('input[name=name]').value).toBe('Math');
  click('Lectures');
  expect(root.querySelector('li').textContent).toContain('Alex');
  click('Edit');
  expect(root.querySelector('form select[name=course]').value).toBe('');
  expect(root.querySelector('form select[name=instructor]').value).toBe('');
  expect(root.querySelector('form option[value="c"]')).toBeNull();
  expect(root.querySelector('form option[value="i"]')).toBeNull();
  click('Instructors');
  click('Edit');
  expect(root.querySelector('input[name=username]').value).toBe('alex');
  expect(root.querySelector('input[name=password]').required).toBe(false);
  ReactDOM.unmountComponentAtNode(root);
  root.remove();
});

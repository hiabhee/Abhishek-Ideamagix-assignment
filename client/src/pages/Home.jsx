import React, { useState } from 'react';

import { request } from '../utils/apiWrapper';
import '../css/Home.css';

import Admin from './Admin';

function Home() {
  const [session, setSession] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  async function login(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');

    try {
      const nextSession = await request('/login', Object.fromEntries(form));
      const path =
        nextSession.account.role === 'admin' ? '/admin' : '/my-lectures';
      setData(await request(path, null, nextSession.token));
      setSession(nextSession);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function logout() {
    try {
      await request('/logout', {}, session.token);
      setSession(null);
      setData(null);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main
      className={`mx-auto space-y-5 px-4 py-8 ${
        session
          ? 'max-w-5xl'
          : 'flex min-h-screen max-w-sm flex-col justify-center'
      }`}
    >
      <h1 className={`text-2xl font-bold ${session ? '' : 'text-center'}`}>
        Lecture Scheduling
      </h1>
      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {!session ? (
        <form className="panel space-y-4" onSubmit={login}>
          <p>
            <label>
              Username{' '}
              <input name="username" autoComplete="username" required />
            </label>
          </p>
          <p>
            <label>
              Password{' '}
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
          </p>
          <button className="button mx-auto block" type="submit">
            Sign in
          </button>
        </form>
      ) : (
        <>
          <p className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 font-medium">
            {session.account.name}{' '}
            <button className="button" type="button" onClick={logout}>
              Sign out
            </button>
          </p>
          {session.account.role === 'admin' ? (
            <Admin data={data} setData={setData} token={session.token} />
          ) : (
            <section className="panel">
              <h2>My lectures</h2>
              {data.length === 0 ? (
                <p>No lectures assigned.</p>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {data.map((lecture) => (
                    <li className="py-2" key={lecture._id}>
                      {lecture.date} — {lecture.course.name}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}

export default Home;

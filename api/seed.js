const mongoose = require('mongoose');
const connect = require('./src/utils/mongo-setup');
const User = require('./src/models/user');
const Course = require('./src/models/course');
const { savePassword } = require('./src/utils/password');

async function seed() {
  await connect();
  await User.init();

  const users = [
    { name: 'Admin', username: 'admin', role: 'admin' },
    { name: 'Rahul', username: 'rahul', role: 'instructor' },
    { name: 'Priya', username: 'priya', role: 'instructor' },
    { name: 'Neha', username: 'neha', role: 'instructor' },
  ];

  const reset = process.argv.includes('--reset');

  for (const user of users) {
    const password = `${user.username}@123`;
    const savedPassword = await savePassword(password);
    const update = reset
      ? { $setOnInsert: user, $set: { password: savedPassword } }
      : { $setOnInsert: { ...user, password: savedPassword } };
    const result = await User.updateOne({ username: user.username }, update, {
      upsert: true,
    });

    if (reset || result.upsertedId) {
      console.log(user.username + ' / ' + password);
    } else {
      console.log(user.username + ' already exists');
    }
  }

  const courses = [
    {
      name: 'JavaScript Basics',
      level: 'Beginner',
      description: 'Learn variables, functions, arrays, and objects.',
      image:
        'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons/javascript/javascript-original.svg',
    },
    {
      name: 'React Fundamentals',
      level: 'Beginner',
      description: 'Build pages with components, props, and state.',
      image:
        'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons/react/react-original.svg',
    },
    {
      name: 'MongoDB Basics',
      level: 'Beginner',
      description: 'Store and query documents in MongoDB.',
      image:
        'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons/mongodb/mongodb-original.svg',
    },
  ];

  await Course.init();
  for (const course of courses) {
    const result = await Course.updateOne(
      { name: course.name },
      { $setOnInsert: course },
      { upsert: true, collation: { locale: 'en', strength: 2 } },
    );
    if (result.upsertedId) console.log(`Added course: ${course.name}`);
  }
}

seed()
  .catch(() => {
    console.error(
      'Could not create accounts. Check DB_URL and your database connection.',
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

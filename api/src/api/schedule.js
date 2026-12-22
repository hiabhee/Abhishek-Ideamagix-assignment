const express = require('express');
const { randomBytes } = require('crypto');
const { isValidObjectId } = require('mongoose');
const { errorWrap } = require('../middleware');
const User = require('../models/user');
const Course = require('../models/course');
const Lecture = require('../models/lecture');
const connect = require('../utils/mongo-setup');
const { checkPassword, savePassword } = require('../utils/password');

const router = express.Router();
const sessions = new Map();
const tokenBytes = 32;
const duplicateKey = 11000;
let database;

router.use(
  errorWrap(async (req, res, next) => {
    if (!database) {
      database = connect()
        .then(() => Lecture.init())
        .catch((error) => {
          database = undefined;
          throw error;
        });
    }
    await database;
    next();
  }),
);

router.post(
  '/login',
  errorWrap(async (req, res) => {
    const { username, password } = req.body;
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res
        .status(400)
        .json({ message: 'Enter your username and password.' });
    }

    const user = await User.findOne({
      username: username.trim().toLowerCase(),
    }).select('+password');
    if (
      !user ||
      user.inactive ||
      !(await checkPassword(password, user.password))
    ) {
      return res
        .status(401)
        .json({ message: 'Incorrect username or password.' });
    }

    const token = randomBytes(tokenBytes).toString('hex');
    const account = { id: user.id, name: user.name, role: user.role };
    sessions.set(token, account);
    res.json({ token, account });
  }),
);

router.use((req, res, next) => {
  const authorization = req.get('Authorization') || '';
  req.token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  req.user = sessions.get(req.token);

  if (!req.user) {
    return res.status(401).json({ message: 'Please sign in.' });
  }
  next();
});

router.post('/logout', (req, res) => {
  sessions.delete(req.token);
  res.sendStatus(204);
});

router.get(
  '/my-lectures',
  errorWrap(async (req, res) => {
    const lectures = await Lecture.find({ instructor: req.user.id })
      .populate('course', 'name')
      .sort('date');
    res.json(lectures);
  }),
);

router.use((req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admins can do this.' });
  }
  next();
});

router.get(
  '/admin',
  errorWrap(async (req, res) => {
    const instructors = await User.find({ role: 'instructor' })
      .select('name username inactive')
      .sort('name');
    const courses = await Course.find().sort('name');
    const lectures = await Lecture.find().sort('date');
    res.json({ instructors, courses, lectures });
  }),
);

router.param('id', (req, res, next, id) => {
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid ID.' });
  }
  next();
});

const saveCourse = errorWrap(async (req, res) => {
  const { id } = req.params;
  const { name, level, description, image } = req.body;
  if (
    ![name, level, description, image].every(
      (value) => typeof value === 'string' && value.trim(),
    ) ||
    !/^https?:\/\/\S+$/i.test(image.trim())
  ) {
    return res.status(400).json({
      message: 'Enter all course details and an HTTP or HTTPS image URL.',
    });
  }
  await Course.init();
  try {
    const fields = { name, level, description, image };
    const course = id
      ? await Course.findByIdAndUpdate(id, fields, {
          new: true,
          runValidators: true,
        })
      : await Course.create(fields);
    if (!course) {
      return res.status(404).json({ message: 'Course not found.' });
    }
    res.status(id ? 200 : 201).json(course);
  } catch (error) {
    if (error.code === duplicateKey) {
      return res
        .status(409)
        .json({ message: 'A course with this name already exists.' });
    }
    throw error;
  }
});

router.post('/courses', saveCourse);
router.put('/courses/:id', saveCourse);
router.patch(
  '/courses/:id',
  errorWrap(async (req, res) => {
    const { archived } = req.body;
    if (typeof archived !== 'boolean') {
      return res.status(400).json({ message: 'Choose a course status.' });
    }
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { archived },
      { new: true },
    );
    if (!course) {
      return res.status(404).json({ message: 'Course not found.' });
    }
    res.json(course);
  }),
);

function revokeSessions(id) {
  for (const [token, account] of sessions) {
    if (account.id === id) {
      sessions.delete(token);
    }
  }
}

async function updateInstructor(id, fields) {
  const user = await User.findOneAndUpdate(
    { _id: id, role: 'instructor' },
    fields,
    { new: true, runValidators: true },
  );
  if (user && (fields.inactive || fields.password)) {
    revokeSessions(user.id);
  }
  return user;
}

function sendInstructor(res, user, status) {
  if (!user) {
    return res.status(404).json({ message: 'Instructor not found.' });
  }
  const { _id, name, username, inactive } = user;
  return res.status(status).json({ _id, name, username, inactive });
}

const minPasswordLength = 8;
const saveInstructor = errorWrap(async (req, res) => {
  const { id } = req.params;
  const { name, username, password } = req.body;
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof username !== 'string' ||
    !/^\S+$/.test(username.trim())
  ) {
    return res
      .status(400)
      .json({ message: 'Enter a name and a username without spaces.' });
  }
  const fields = { name: name.trim(), username: username.trim().toLowerCase() };
  if (!id || (password !== undefined && password !== '')) {
    if (
      typeof password !== 'string' ||
      password.trim().length < minPasswordLength
    ) {
      return res
        .status(400)
        .json({ message: 'Use at least 8 characters for the password.' });
    }
    fields.password = await savePassword(password);
  }
  try {
    await User.init();
    const user = id
      ? await updateInstructor(id, fields)
      : await User.create({ ...fields, role: 'instructor' });
    sendInstructor(res, user, id ? 200 : 201);
  } catch (error) {
    if (error.code === duplicateKey) {
      return res
        .status(409)
        .json({ message: 'This username is already taken.' });
    }
    throw error;
  }
});
router.post('/instructors', saveInstructor);
router.put('/instructors/:id', saveInstructor);
router.patch(
  '/instructors/:id',
  errorWrap(async (req, res) => {
    const { inactive } = req.body;
    if (typeof inactive !== 'boolean') {
      return res.status(400).json({ message: 'Choose an instructor status.' });
    }
    sendInstructor(
      res,
      await updateInstructor(req.params.id, { inactive }),
      200,
    );
  }),
);

router.param('lectureId', (req, res, next, id) => {
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid lecture ID.' });
  }
  next();
});

const saveLecture = errorWrap(async (req, res) => {
  const { lectureId } = req.params;
  const { course, instructor, date } = req.body;
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  ) {
    return res.status(400).json({ message: 'Choose a valid lecture date.' });
  }
  if (
    typeof course !== 'string' ||
    !isValidObjectId(course) ||
    !(await Course.exists({ _id: course, archived: { $ne: true } }))
  ) {
    return res.status(400).json({ message: 'Choose an active course.' });
  }
  if (
    typeof instructor !== 'string' ||
    !isValidObjectId(instructor) ||
    !(await User.exists({
      _id: instructor,
      role: 'instructor',
      inactive: { $ne: true },
    }))
  ) {
    return res.status(400).json({ message: 'Choose an active instructor.' });
  }

  try {
    const fields = { course, instructor, date };
    if (!lectureId) {
      return res.status(201).json(await Lecture.create(fields));
    }
    const lecture = await Lecture.findByIdAndUpdate(lectureId, fields, {
      new: true,
      runValidators: true,
    });
    if (!lecture) {
      return res.status(404).json({ message: 'Lecture not found.' });
    }
    res.json(lecture);
  } catch (error) {
    if (error.code === duplicateKey) {
      return res.status(409).json({
        message: 'This instructor already has a lecture on that date.',
      });
    }
    throw error;
  }
});

router.post('/lectures', saveLecture);
router.put('/lectures/:lectureId', saveLecture);
router.delete(
  '/lectures/:lectureId',
  errorWrap(async (req, res) => {
    const lecture = await Lecture.findByIdAndDelete(req.params.lectureId);
    if (!lecture) {
      return res.status(404).json({ message: 'Lecture not found.' });
    }
    res.sendStatus(204);
  }),
);

module.exports = router;

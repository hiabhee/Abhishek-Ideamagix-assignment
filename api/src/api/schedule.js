const express = require('express');
const { randomBytes } = require('crypto');
const { isValidObjectId } = require('mongoose');
const { errorWrap } = require('../middleware');
const User = require('../models/user');
const Course = require('../models/course');
const Lecture = require('../models/lecture');
const connect = require('../utils/mongo-setup');
const { checkPassword } = require('../utils/password');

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
    if (!user || !(await checkPassword(password, user.password))) {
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
      .select('name')
      .sort('name');
    const courses = await Course.find().sort('name');
    const lectures = await Lecture.find().sort('date');
    res.json({ instructors, courses, lectures });
  }),
);

router.post(
  '/courses',
  errorWrap(async (req, res) => {
    const { name, level, description, image } = req.body;
    if (
      ![name, level, description, image].every(
        (value) => typeof value === 'string' && value.trim(),
      ) ||
      !/^https?:\/\/\S+$/i.test(image.trim())
    ) {
      return res
        .status(400)
        .json({
          message: 'Enter all course details and an HTTP or HTTPS image URL.',
        });
    }
    const course = await Course.create({ name, level, description, image });
    res.status(201).json(course);
  }),
);

router.post(
  '/lectures',
  errorWrap(async (req, res) => {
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
      !(await Course.exists({ _id: course }))
    ) {
      return res.status(400).json({ message: 'Choose a course.' });
    }
    if (
      typeof instructor !== 'string' ||
      !isValidObjectId(instructor) ||
      !(await User.exists({ _id: instructor, role: 'instructor' }))
    ) {
      return res.status(400).json({ message: 'Choose an instructor.' });
    }

    try {
      const lecture = await Lecture.create({ course, instructor, date });
      res.status(201).json(lecture);
    } catch (error) {
      if (error.code === duplicateKey) {
        return res
          .status(409)
          .json({
            message: 'This instructor already has a lecture on that date.',
          });
      }
      throw error;
    }
  }),
);

module.exports = router;

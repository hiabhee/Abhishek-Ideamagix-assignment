const request = require('supertest');
const app = require('../src/app');
const Course = require('../src/models/course');
const Lecture = require('../src/models/lecture');
const User = require('../src/models/user');
const { savePassword } = require('../src/utils/password');

jest.mock('../src/utils/mongo-setup', () => jest.fn().mockResolvedValue());

const lecture = {
  course: '507f1f77bcf86cd799439011',
  instructor: '507f1f77bcf86cd799439012',
  date: '2030-01-15',
};

let token;

beforeAll(async () => {
  const password = 'test-password';
  jest.spyOn(Lecture, 'init').mockResolvedValue();
  jest.spyOn(User, 'findOne').mockReturnValue({
    select: jest.fn().mockResolvedValue({
      id: '507f1f77bcf86cd799439013',
      name: 'Test Admin',
      role: 'admin',
      password: await savePassword(password),
    }),
  });
  jest.spyOn(User, 'exists').mockResolvedValue({ _id: lecture.instructor });
  jest.spyOn(Course, 'exists').mockResolvedValue({ _id: lecture.course });

  const response = await request(app)
    .post('/api/login')
    .send({ username: 'admin', password })
    .expect(200);
  token = response.body.token;
});

afterAll(() => {
  jest.restoreAllMocks();
});

test('returns 201 when a lecture is assigned', async () => {
  const create = jest.spyOn(Lecture, 'create').mockResolvedValueOnce(lecture);

  await request(app)
    .post('/api/lectures')
    .set('Authorization', `Bearer ${token}`)
    .send(lecture)
    .expect(201, lecture);

  expect(create).toHaveBeenCalledWith(lecture);
});

test('returns 409 when MongoDB rejects a duplicate assignment', async () => {
  const duplicate = Object.assign(new Error('Duplicate key'), { code: 11000 });
  jest.spyOn(Lecture, 'create').mockRejectedValueOnce(duplicate);

  await request(app)
    .post('/api/lectures')
    .set('Authorization', `Bearer ${token}`)
    .send(lecture)
    .expect(409, {
      message: 'This instructor already has a lecture on that date.',
    });
});

test('declares a unique index on instructor and date', () => {
  expect(Lecture.schema.indexes()).toContainEqual([
    { instructor: 1, date: 1 },
    expect.objectContaining({ unique: true }),
  ]);
});

test('enforces case-insensitive course uniqueness and reports duplicates', async () => {
  expect(Course.schema.indexes()).toContainEqual([
    { name: 1 },
    expect.objectContaining({
      unique: true,
      collation: { locale: 'en', strength: 2 },
    }),
  ]);
  jest.spyOn(Course, 'init').mockResolvedValue();
  jest.spyOn(Course, 'create').mockRejectedValueOnce({ code: 11000 });
  await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: 'Math',
      level: '1',
      description: 'Basics',
      image: 'https://example.com/math.png',
    })
    .expect(409);
});

const id = '507f1f77bcf86cd799439014';
test('updates a lecture and rejects scheduling conflicts', async () => {
  const update = jest
    .spyOn(Lecture, 'findByIdAndUpdate')
    .mockResolvedValueOnce(lecture)
    .mockRejectedValueOnce({ code: 11000 });
  const edit = () =>
    request(app)
      .put(`/api/lectures/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(lecture);
  await edit().expect(200, lecture);
  expect(update).toHaveBeenCalledWith(id, lecture, {
    new: true,
    runValidators: true,
  });
  await edit().expect(409);
});

test('deletes the requested lecture and reports a missing lecture', async () => {
  const remove = jest
    .spyOn(Lecture, 'findByIdAndDelete')
    .mockResolvedValueOnce(lecture)
    .mockResolvedValueOnce(null);
  const del = () =>
    request(app)
      .delete(`/api/lectures/${id}`)
      .set('Authorization', `Bearer ${token}`);
  await del().expect(204);
  expect(remove).toHaveBeenCalledWith(id);
  await del().expect(404);
});

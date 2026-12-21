const { randomBytes, scrypt, timingSafeEqual } = require('crypto');
const { promisify } = require('util');

const hash = promisify(scrypt);
const saltBytes = 16;
const keyBytes = 64;

async function savePassword(password) {
  const salt = randomBytes(saltBytes).toString('hex');
  const key = await hash(password, salt, keyBytes);
  return `${salt}:${key.toString('hex')}`;
}

async function checkPassword(password, savedPassword) {
  const [salt, savedKey] = savedPassword.split(':');
  const key = await hash(password, salt, keyBytes);
  return timingSafeEqual(key, Buffer.from(savedKey, 'hex'));
}

module.exports = { savePassword, checkPassword };

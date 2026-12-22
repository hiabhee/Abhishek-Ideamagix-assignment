import axios from 'axios';

const baseURL = process.env.REACT_APP_VERCEL_URL
  ? `https://${process.env.REACT_APP_VERCEL_URL}/api`
  : 'http://localhost:9000/api';

export async function request(
  path,
  data,
  token,
  method = data ? 'post' : 'get',
) {
  try {
    const response = await axios({
      method,
      url: baseURL + path,
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || 'Could not reach the API.',
    );
  }
}

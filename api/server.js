const app = require('./src/app');

const port = Number(process.env.PORT || 9000);
app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});

import express from 'express';
import usersRouter from './routers/users.js';  // Perhatikan .js di akhir path
import productsRouter from './routers/products.js';  // Perhatikan .js di akhir path
import buyersRouter from './routers/buyers.js';  // Perhatikan .js di akhir path
import ordersRouter from './routers/orders.js';  // Perhatikan .js di akhir path
import detail_ordersRouter from './routers/detail_orders.js';  // Perhatikan .js di akhir path
import ratingsRouter from './routers/ratings.js';  // Perhatikan .js di akhir path
import vouchersRouter from './routers/vouchers.js';  // Perhatikan .js di akhir path

const app = express();
const PORT = 3000;

app.use(express.json());

// Gunakan router
app.use('/users', usersRouter);
app.use('/products', productsRouter);
app.use('/buyers', buyersRouter);
app.use('/orders', ordersRouter);
app.use('/details', detail_ordersRouter);
app.use('/ratings', ratingsRouter);
app.use('/vouchers', vouchersRouter);

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

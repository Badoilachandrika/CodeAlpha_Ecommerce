const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
const fs = require("fs");

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

app.use(
  session({
    secret: "secret-key",
    resave: false,
    saveUninitialized: true,
  })
);

// Load products
let products = JSON.parse(fs.readFileSync("products.json", "utf-8"));

// Load users
let users = [];
if (fs.existsSync("users.json")) {
  users = JSON.parse(fs.readFileSync("users.json", "utf-8"));
}

// ---------- ROUTES ----------

// Home Page
app.get("/", (req, res) => {
  res.render("index", {
    products: products,
    userName: req.session.userName || null,
  });
});

// Register Page
app.get("/register", (req, res) => {
  res.render("register");
});

// Handle Register
app.post("/register", (req, res) => {
  const { name, email, password } = req.body;
  const existingUser = users.find((u) => u.email === email);

  if (existingUser) {
    return res.send("⚠ User already exists. Please login.");
  }

  users.push({ name, email, password });
  fs.writeFileSync("users.json", JSON.stringify(users, null, 2));
  res.redirect("/login");
});

// Login Page
app.get("/login", (req, res) => {
  res.render("login");
});

// Handle Login
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = users.find(
    (u) => u.email === email && u.password === password
  );

  if (!user) {
    return res.send("Invalid credentials. Try again.");
  }

  req.session.userName = user.name;
  if (!req.session.cart) req.session.cart = [];
  res.redirect("/");
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

// Add to Cart
app.get("/add-to-cart/:id", (req, res) => {
  const product = products.find((p) => p.id == req.params.id);
  if (!product) return res.send("⚠ Product not found.");

  if (!req.session.cart) req.session.cart = [];
  req.session.cart.push(product);

  res.redirect("/cart");
});

// Cart Page
app.get("/cart", (req, res) => {
  res.render("cart", {
    cart: req.session.cart || [],
    userName: req.session.userName || null,
  });
});

// Remove from Cart
app.get("/remove-from-cart/:id", (req, res) => {
  if (!req.session.cart) return res.redirect("/cart");

  req.session.cart = req.session.cart.filter(
    (item) => item.id != req.params.id
  );
  res.redirect("/cart");
});

// ✅ Checkout page
app.get('/checkout', (req, res) => {
  const cart = req.session.cart || [];
  const total = cart.reduce((sum, item) => sum + item.price, 0);
  res.render('checkout', { cart, total, userName: req.session.userName });
});

// ✅ Place order (AFTER checkout route)
app.post('/place-order', (req, res) => {
  // clear cart after placing order
  req.session.cart = [];
  res.send("<h2>✅ Order placed successfully!</h2><a href='/'>Continue Shopping</a>");
});

// Handle Checkout
app.post("/checkout", (req, res) => {
  const { name, address, payment } = req.body;

  // Clear cart after order
  req.session.cart = [];

  res.render("thanks", { name, address, payment });
});

// ---------- START SERVER ----------
app.listen(PORT, () => {
  console.log(` Server running on http://localhost:${PORT}`);
});
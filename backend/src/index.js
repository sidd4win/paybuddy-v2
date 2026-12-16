const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/v1/user", require("./routes/user"));
app.use("/api/v1/account", require("./routes/account"));
app.use("/api/v1/ai", require("./routes/ai"));
app.use("/api/v1/ai", require("./routes/ai"));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Backend running on ${port}`));

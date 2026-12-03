require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();
app.use(cors());
app.use(express.json());

// 创建数据库连接池
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval: true
});

app.get("/", function (req, res) {
    res.send("服务器运行成功！");
});

// 获取名单：只返回姓名和年级
app.get("/api/registrations", async function (req, res) {
    try {
        const [rows] = await pool.query(
            "SELECT name, grade FROM registrations ORDER BY id"
        );
        res.json(rows);
    } catch (error) {
        console.error("查询失败：", error);
        res.status(500).json({ message: "服务器出错了，请稍后再试" });
    }
});

// 提交报名
app.post("/api/registrations", async function (req, res) {
    const name = String(req.body.name || "").trim();
    const studentId = String(req.body.studentId || "").trim();
    const phone = String(req.body.phone || "").trim();
    const grade = String(req.body.grade || "").trim();
    const remark = String(req.body.remark || "").trim();

    if (!name || !studentId || !phone || !grade) {
        return res.status(400).json({ message: "请填写所有必填信息" });
    }

    if (!/^1[3-9]\d{9}$/.test(phone)) {
        return res.status(400).json({ message: "手机号格式不正确" });
    }

    try {
        await pool.query(
            "INSERT INTO registrations (name, student_id, phone, grade, remark) VALUES (?, ?, ?, ?, ?)",
            [name, studentId, phone, grade, remark]
        );
        res.json({ message: "报名成功" });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "这个学号已经报过名了" });
        }
        console.error("保存失败：", error);
        res.status(500).json({ message: "服务器出错了，请稍后再试" });
    }
});
// 检查管理员密码：密码对了才继续往下走
function checkAdmin(req, res, next) {
    const password = process.env.ADMIN_PASSWORD;

    if (!password || req.headers["x-admin-password"] !== password) {
        return res.status(401).json({ message: "密码错误" });
    }

    next();
}

// 管理员获取完整名单
app.get("/api/admin/registrations", checkAdmin, async function (req, res) {
    try {
        const [rows] = await pool.query(
            "SELECT id, name, student_id AS studentId, phone, grade, remark, created_at AS createdAt FROM registrations ORDER BY id"
        );
        res.json(rows);
    } catch (error) {
        console.error("查询失败：", error);
        res.status(500).json({ message: "服务器出错了，请稍后再试" });
    }
});
async function start() {
    try {
        await pool.query("SELECT 1");
        console.log("数据库连接成功");
    } catch (error) {
        console.error("数据库连接失败：", error.message);
        return;
    }

    app.listen(3000, function () {
        console.log("服务器已启动：http://localhost:3000");
    });
}

start();
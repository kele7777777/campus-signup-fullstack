require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const mysql = require("mysql2/promise");
const ExcelJS = require("exceljs");

const app = express();
app.use(cors());
app.use(express.json());

// 让服务器同时提供 client 文件夹里的页面
app.use(express.static(path.join(__dirname, "..", "client")));

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval: true,
    ssl: process.env.DB_SSL === "true"
        ? { minVersion: "TLSv1.2", rejectUnauthorized: true }
        : undefined,
        timezone: "Z"
});

// 每次建立新连接时，明确让数据库用 UTC 时间
pool.pool.on("connection", function (connection) {
    connection.query("SET time_zone = '+00:00'");
});

// 门卫：没设密码，或者密码不对，一律拒绝
function checkAdmin(req, res, next) {
    const password = process.env.ADMIN_PASSWORD;

    if (!password || req.headers["x-admin-password"] !== password) {
        return res.status(401).json({ message: "密码错误" });
    }

    next();
}

// 把一个值变成安全的 CSV 单元格
function csvCell(value) {
    let text = String(value ?? "");

    // 以 = + - @ 开头的内容，Excel 可能当公式执行，加个前缀让它变成普通文字
    if (/^[=+\-@]/.test(text)) {
        text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
}

// 强制 Excel 把这一格当文本显示，避免科学计数法和 #####
function textCell(value) {
    const text = String(value ?? "");

    // 只有数字、斜杠、冒号、空格这类安全字符，才用这个写法
    if (/^[0-9/: ]+$/.test(text)) {
        return '="' + text + '"';
    }

    return csvCell(text);
}

// 公开名单：只返回姓名和年级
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

// 管理员：完整名单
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

// 管理员：导出 xlsx，表头 F1:G1 合并为报名时间
app.get("/api/admin/export", checkAdmin, async function (req, res) {
    console.log("✅ 进入新 xlsx 导出接口");
    try {
        const [rows] = await pool.query(
            "SELECT name, student_id AS studentId, phone, grade, remark, created_at AS createdAt FROM registrations ORDER BY id"
        );

        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("报名表");

        const headerRow = sheet.addRow(["姓名", "学号", "手机号", "年级", "备注", "报名时间", ""]);
        sheet.mergeCells("F1:G1");
        headerRow.font = { bold: true };
        headerRow.alignment = { vertical: "middle", horizontal: "center" };

        sheet.columns = [
            { width: 12 }, { width: 16 }, { width: 16 },
            { width: 10 }, { width: 20 }, { width: 22 }, { width: 10 }
        ];

        rows.forEach(function (row) {
            const time = new Date(row.createdAt).toLocaleString("zh-CN", {
                hour12: false,
                timeZone: "Asia/Shanghai"
            });

            const r = sheet.addRow([
                row.name || "",
                String(row.studentId || ""),
                String(row.phone || ""),
                row.grade || "",
                row.remark || "",
                time,
                ""
            ]);
            r.getCell(2).numFmt = "@";
            r.getCell(3).numFmt = "@";
        });

        const fileName = "报名表.xlsx";
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
        res.setHeader("Cache-Control", "no-cache");

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error("导出失败：", error);
        res.status(500).json({ message: "导出失败，请稍后再试" });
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

    const port = process.env.PORT || 3000;
    app.listen(port, function () {
        console.log("服务器已启动，端口 " + port);
    });
}

start();

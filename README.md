# 校园活动报名系统

一个前后端分离的小项目，用于校园活动在线报名。
![页面截图](docs/活动报名.png)

## 功能

- 填写姓名、学号、手机号、年级、备注并提交报名
- 前端和后端都会检查手机号格式和必填项
- 同一学号不能重复报名（数据库唯一约束）
- 页面显示报名名单，只公开姓名和年级，不显示学号和手机号

## 技术栈

- 前端：HTML、CSS、JavaScript
- 后端：Node.js、Express
- 数据库：MySQL

## 运行方法

1. 在 MySQL 中创建数据库和表：

```sql
CREATE DATABASE campus_signup CHARACTER SET utf8mb4;
USE campus_signup;
CREATE TABLE registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  student_id VARCHAR(30) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  grade VARCHAR(10) NOT NULL,
  remark TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

2. 进入 `server` 文件夹，复制 `.env.example` 为 `.env`，填入你的数据库密码
3. 安装依赖并启动服务器：

```bash
cd server
npm install
node server.js
```

4. 用浏览器打开 `client/index.html`

## 后续计划

- 部署到公网
- 管理员页面
## 作者

kele，正在摸大鱼🤭(●ˇ∀ˇ●)
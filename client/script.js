const form = document.getElementById("registration-form");
const submitButton = form.querySelector('button[type="submit"]');
const listElement = document.getElementById("list");
const totalElement = document.getElementById("total");

const API_URL = "http://localhost:3000/api/registrations";

let isSubmitting = false;

// 向服务器要名单，显示到页面上
async function showList() {
    try {
        const response = await fetch(API_URL);
        const registrations = await response.json();

        totalElement.textContent = registrations.length;
        listElement.innerHTML = "";

        registrations.forEach(function (item) {
            const li = document.createElement("li");
            li.textContent = item.name + "（" + item.grade + "）";
            listElement.appendChild(li);
        });
    } catch (error) {
        console.error("获取名单失败：", error);
        totalElement.textContent = "?";
    }
}

showList();

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (isSubmitting) {
        return;
    }

    const name = document.getElementById("name").value.trim();
    const studentId = document.getElementById("student-id").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const grade = document.getElementById("grade").value;
    const remark = document.getElementById("remark").value.trim();

    if (name.length === 0) {
        alert("姓名不能为空，也不能只输入空格！");
        return;
    }

    if (!studentId || !phone || !grade) {
        alert("请填写所有必填信息！");
        return;
    }

    if (!/^1[3-9]\d{9}$/.test(phone)) {
        alert("请输入有效的中国大陆手机号码！");
        return;
    }

    isSubmitting = true;
    submitButton.disabled = true;
    submitButton.textContent = "正在提交...";

    try {
        // 把报名信息发给服务器
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, studentId, phone, grade, remark })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message);
            return;
        }

        await showList();
        alert("报名成功！欢迎参加校园编程交流会。");
        form.reset();
    } catch (error) {
        console.error("报名处理失败：", error);
        alert("无法连接服务器，请确认服务器已经启动。");
    } finally {
        isSubmitting = false;
        submitButton.disabled = false;
        submitButton.textContent = "提交报名";
    }
});
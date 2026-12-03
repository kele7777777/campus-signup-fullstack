const form = document.getElementById("registration-form");
const submitButton = form.querySelector('button[type="submit"]');
const listElement = document.getElementById("list");
const totalElement = document.getElementById("total");

const API_URL = "http://localhost:3000/api/registrations";

let isSubmitting = false;

// 显示成功消息
function showSuccess(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.textContent = message;
    successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 16px 24px;
        background: linear-gradient(135deg, var(--success), #34d399);
        color: white;
        border-radius: 12px;
        box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3);
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
        font-weight: 500;
    `;
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => successDiv.remove(), 300);
    }, 3000);
}

// 显示错误消息
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 16px 24px;
        background: linear-gradient(135deg, var(--error), #f87171);
        color: white;
        border-radius: 12px;
        box-shadow: 0 4px 16px rgba(239, 68, 68, 0.3);
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
        font-weight: 500;
    `;
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => errorDiv.remove(), 300);
    }, 5000);
}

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

// 辅助函数：设置字段错误状态
function setFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.classList.add('error');
        field.classList.remove('success');
        field.focus();
        showError(message);
    }
}

// 辅助函数：设置字段成功状态
function setFieldSuccess(fieldId) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.classList.add('success');
        field.classList.remove('error');
    }
}

// 辅助函数：清除所有验证状态
function clearValidationStates() {
    const fields = form.querySelectorAll('input, select, textarea');
    fields.forEach(field => {
        field.classList.remove('error', 'success');
    });
}

showList();

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (isSubmitting) {
        return;
    }

    // 清除之前的错误状态
    clearValidationStates();

    const name = document.getElementById("name").value.trim();
    const studentId = document.getElementById("student-id").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const grade = document.getElementById("grade").value;
    const remark = document.getElementById("remark").value.trim();

    // 验证姓名
    if (name.length === 0) {
        setFieldError("name", "姓名不能为空");
        return;
    } else {
        setFieldSuccess("name");
    }

    // 验证学号
    if (!studentId) {
        setFieldError("student-id", "学号不能为空");
        return;
    } else {
        setFieldSuccess("student-id");
    }

    // 验证手机号
    if (!phone) {
        setFieldError("phone", "手机号不能为空");
        return;
    } else if (!/^1[3-9]\d{9}$/.test(phone)) {
        setFieldError("phone", "请输入有效的中国大陆手机号码");
        return;
    } else {
        setFieldSuccess("phone");
    }

    // 验证年级
    if (!grade) {
        setFieldError("grade", "请选择年级");
        return;
    } else {
        setFieldSuccess("grade");
    }

    isSubmitting = true;
    submitButton.disabled = true;
    submitButton.classList.add('loading');
    submitButton.textContent = "";

    try {
        // 把报名信息发给服务器
        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, studentId, phone, grade, remark })
        });

        const result = await response.json();

        if (!response.ok) {
            // 如果是学号重复错误，特别处理学号字段
            if (result.message && result.message.includes("学号")) {
                setFieldError("student-id", result.message);
            } else {
                showError(result.message || "报名失败，请重试");
            }
            return;
        }

        await showList();
        showSuccess("报名成功！欢迎参加校园编程交流会。");
        form.reset();
        clearValidationStates();
    } catch (error) {
        console.error("报名处理失败：", error);
        showError("无法连接服务器，请确认服务器已经启动。");
    } finally {
        isSubmitting = false;
        submitButton.disabled = false;
        submitButton.classList.remove('loading');
        submitButton.textContent = "提交报名";
    }
});
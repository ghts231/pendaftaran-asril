console.log('Script loaded! v2');

// DOM Elements
const sidebarLinks = document.querySelectorAll('.sidebar-menu li');

const contentSections = document.querySelectorAll('.content-section');
const sidebar = document.querySelector('.sidebar');
const toggleSidebarBtn = document.querySelector('.toggle-sidebar');
const themeToggleBtn = document.getElementById('theme-toggle');
const body = document.body;
const studentForm = document.getElementById('student-form');
const tableBody = document.querySelector('#students-table tbody');
const searchInput = document.getElementById('search-input');
const totalStudentsEl = document.getElementById('total-students');
const totalMajorsEl = document.getElementById('total-majors');
const totalClassesEl = document.getElementById('total-classes');
const totalFeesEl = document.getElementById('total-fees');
const classDistEl = document.getElementById('class-distribution');
const majorDistEl = document.getElementById('major-distribution');
const currentTimeEl = document.getElementById('current-time');
const currentDateEl = document.getElementById('current-date');
const pageHeader = document.getElementById('page-header');

// Constants
const REGISTRATION_FEE = 150000;
const APP_NAME = "MAM 1 Paciran";

// State
let students = JSON.parse(localStorage.getItem('students')) || [];
let isEditing = false;
let currentEditId = null;

// Initialize when ready
document.addEventListener('DOMContentLoaded', () => {
    loadTheme();
    renderTable();
    updateDashboard();
    startClock();

    // ... rest of init logic specifically for flatpickr and hash
    // Initialize Flatpickr safely
    if (typeof flatpickr !== 'undefined') {
        flatpickr("#tanggal_lahir", {
            dateFormat: "Y-m-d",
            altInput: true,
            altFormat: "j F Y",
            locale: "id",
            maxDate: "today",
            onChange: function (selectedDates, dateStr, instance) {
                if (dateStr) calculateAge(dateStr);
            }
        });
    }



    const hash = window.location.hash.substring(1) || 'dashboard';
    navigateTo(hash);
    initPaymentLogic();
});

function initPaymentLogic() {
    const biayaInput = document.getElementById('biaya_daftar');
    const bayarInput = document.getElementById('uang_diterima');

    // Auto format on load/type
    [biayaInput, bayarInput].forEach(input => {
        input.addEventListener('keyup', (e) => {
            input.value = formatCurrencyInput(input.value);
            calculateBalance();
        });
        // Also handle branding on initial load
        if (input.value) input.value = formatCurrencyInput(input.value);
    });
}

function formatCurrencyInput(angka) {
    if (!angka) return '';
    let number_string = angka.replace(/[^,\d]/g, '').toString();

    // Allow empty to not trap user
    if (!number_string) return '';

    let split = number_string.split(',');
    let sisa = split[0].length % 3;
    let rupiah = split[0].substr(0, sisa);
    let ribuan = split[0].substr(sisa).match(/\d{3}/gi);

    if (ribuan) {
        let separator = sisa ? '.' : '';
        rupiah += separator + ribuan.join('.');
    }

    rupiah = split[1] !== undefined ? rupiah + ',' + split[1] : rupiah;
    return 'Rp ' + rupiah;
}

function parseCurrency(str) {
    if (!str) return 0;
    return Number(str.replace(/[^0-9,-]+/g, ""));
}

function calculateBalance() {
    const biayaStr = document.getElementById('biaya_daftar').value;
    const bayarStr = document.getElementById('uang_diterima').value;

    const biaya = parseCurrency(biayaStr);
    const bayar = parseCurrency(bayarStr);

    const balance = bayar - biaya;

    const statusText = document.getElementById('status-text');
    const balanceContainer = document.getElementById('balance-container');
    const balanceLabel = document.getElementById('balance-label');
    const balanceAmount = document.getElementById('balance-amount');

    if (balance >= 0) {
        statusText.innerText = 'LUNAS';
        statusText.style.color = 'var(--primary-color)';

        if (balance > 0) {
            balanceContainer.style.display = 'flex';
            balanceLabel.innerText = 'Kembalian:';
            balanceAmount.innerText = formatCurrencyInput(balance.toString());
            balanceAmount.style.color = 'var(--primary-color)';
        } else {
            balanceContainer.style.display = 'none';
        }
    } else {
        statusText.innerText = 'BELUM LUNAS';
        statusText.style.color = '#ef476f'; // Red

        balanceContainer.style.display = 'flex';
        balanceLabel.innerText = 'Kekurangan:';
        balanceAmount.innerText = formatCurrencyInput(Math.abs(balance).toString());
        balanceAmount.style.color = '#ef476f';
    }
}

/* =========================================
   NAVIGATION & UI
   ========================================= */

// Sidebar Navigation
sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        // Only if it has data-target
        if (link.dataset.target) {
            e.preventDefault();
            const target = link.dataset.target;
            navigateTo(target);

            // On mobile, close sidebar after click
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('active');
            }
        }
    });
});

function navigateTo(targetId) {
    if (!document.getElementById(targetId)) return;

    // Update Sidebar Active State
    sidebarLinks.forEach(item => {
        if (item.dataset.target === targetId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Show Content Section
    contentSections.forEach(section => {
        if (section.id === targetId) {
            section.classList.add('active');
            // Update Header Title
            const titleMap = {
                'dashboard': 'Dashboard',
                'add-student': isEditing ? 'Edit Siswa' : 'Tambah Siswa',
                'student-list': 'Data Siswa',
                'search-student': 'Cari Siswa',
                'settings': 'Pengaturan',
                'about': 'Tentang Aplikasi'
            };
            pageHeader.innerText = titleMap[targetId] || 'Aplikasi Pendaftaran';
        } else {
            section.classList.remove('active');
        }
    });

    // Reset form if leaving add-student and not editing (optional UX choice)
    if (targetId !== 'add-student') {
        if (!isEditing) resetForm(); // Keep form if simply switching tabs? Maybe better to clear if creating new.
    }
}

// Sidebar Toggle (Mobile)
toggleSidebarBtn.addEventListener('click', () => {
    sidebar.classList.toggle('active');
});

// Dark Mode Toggle
themeToggleBtn.addEventListener('click', () => {
    body.classList.toggle('dark-mode');
    const isDark = body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    updateThemeIcon(isDark);
});

function loadTheme() {
    const isDark = localStorage.getItem('darkMode') === 'true';
    if (isDark) {
        body.classList.add('dark-mode');
    }
    updateThemeIcon(isDark);

    // Checkbox inside settings
    const settingToggle = document.getElementById('setting-dark-mode');
    if (settingToggle) {
        settingToggle.checked = isDark;
        settingToggle.addEventListener('change', () => {
            themeToggleBtn.click();
        });
    }
}

function updateThemeIcon(isDark) {
    const icon = themeToggleBtn.querySelector('i');
    if (isDark) {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    } else {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
    }
}

/* =========================================
   CLOCK
   ========================================= */
function startClock() {
    function update() {
        const now = new Date();

        // Time
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        currentTimeEl.innerText = `${hours}:${minutes}:${seconds} WIB`;

        // Date
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        currentDateEl.innerText = now.toLocaleDateString('id-ID', options);
    }
    update();
    setInterval(update, 1000);
}

/* =========================================
   CORE LOGIC - CRUD
   ========================================= */

// Calculate Age
function calculateAge(dateString) {
    const birthDate = new Date(dateString);
    const today = new Date();

    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();

    if (months < 0 || (months === 0 && today.getDate() < birthDate.getDate())) {
        years--;
        months += 12;
    }

    // Simple logic for days not strictly required by prompt "tahun, bulan, lahir" -> likely means Years, Months.
    // Prompt says: "Umur dihitung otomatis dari tanggal lahir (tahun, bulan, lahir)"
    // I will format as "X Tahun Y Bulan"

    const ageText = `${years} Tahun ${months} Bulan`;
    document.getElementById('umur').value = ageText;
    return ageText;
}

// Form Submit Handler
studentForm.addEventListener('submit', (e) => {
    e.preventDefault();

    // Basic formatting
    const rawBiaya = document.getElementById('biaya_daftar').value.replace(/\./g, '');
    const rawBayar = document.getElementById('uang_diterima').value.replace(/\./g, '');

    const studentData = {
        id: isEditing ? currentEditId : Date.now().toString(),
        nama: document.getElementById('nama').value,
        tempat: document.getElementById('tempat_lahir').value,
        tanggal: document.getElementById('tanggal_lahir').value,
        umur: parseInt(document.getElementById('umur').value),
        alamat: document.getElementById('alamat').value,
        kelas: document.getElementById('kelas').value,
        jurusan: document.getElementById('jurusan').value,
        biaya: parseInt(rawBiaya) || 0,
        uang_diterima: parseInt(rawBayar) || 0,
        tanggal_daftar: isEditing ? students.find(s => s.id === currentEditId).tanggal_daftar : new Date().toISOString()
    };

    if (isEditing) {
        // UPDATING EXISTING DATA
        const index = students.findIndex(s => s.id === currentEditId);
        if (index !== -1) {
            students[index] = studentData;
            Swal.fire({
                icon: 'success',
                title: 'Berhasil!',
                text: 'Data siswa berhasil diperbarui.',
                timer: 1500,
                showConfirmButton: false
            });
            isEditing = false;
            currentEditId = null;
            document.querySelector('.form-header h3').innerHTML = '<i class="fa-solid fa-user-plus"></i> Form Pendaftaran Siswa';
            document.querySelector('#student-form button[type="submit"]').innerHTML = '<i class="fa-solid fa-save"></i> Simpan Data';
        }
    } else {
        // ADDING NEW DATA
        students.push(studentData);
        Swal.fire({
            icon: 'success',
            title: 'Berhasil!',
            text: 'Data siswa berhasil ditambahkan.',
            timer: 1500,
            showConfirmButton: false
        });
    }

    saveAndRender();
    studentForm.reset();
    navigateTo('student-list');
});

function saveAndRender() {
    localStorage.setItem('students', JSON.stringify(students));
    renderTable();
    updateDashboard();
}

function resetForm() {
    studentForm.reset();
    document.getElementById('student-id').value = '';
    isEditing = false;
    currentEditId = null;
    pageHeader.innerText = 'Tambah Siswa'; // Reset header if stuck
}

// Render Table
function renderTable(searchTerm = '') {
    tableBody.innerHTML = '';

    const filtered = students.filter(student => {
        const term = searchTerm.toLowerCase();
        return (
            student.nama.toLowerCase().includes(term) ||
            student.kelas.toLowerCase().includes(term) ||
            student.jurusan.toLowerCase().includes(term) ||
            student.alamat.toLowerCase().includes(term)
        );
    });

    if (filtered.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center">Tidak ada data siswa.</td></tr>';
        return;
    }

    filtered.forEach((student, index) => {
        const tr = document.createElement('tr');

        // Format display Date
        const dateObj = new Date(student.tanggal);
        const dateStr = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${student.nama}</strong></td>
            <td>
                <div>${student.tempat}, ${dateStr}</div>
                <small class="text-secondary">${student.umur}</small>
            </td>
            <td>
                <span class="badge">${student.kelas} - ${student.jurusan}</span>
            </td>
            <td>${student.alamat}</td>
            <td>
                ${(() => {
                const biaya = student.biaya || 0;
                const bayar = student.uang_diterima || 0;
                const balance = bayar - biaya;

                if (balance >= 0) {
                    return '<span class="badge" style="background: rgba(0, 184, 148, 0.1); color: var(--primary-color);">Lunas</span>';
                } else {
                    return `
                            <div style="color: #ef476f; font-weight:bold; font-size: 0.85rem;">
                                Belum Lunas
                            </div>
                            <small class="text-secondary" style="color: #ef476f !important;">
                                Kurang: ${formatRupiah(Math.abs(balance))}
                            </small>
                        `;
                }
            })()}
            </td>
            <td>
                 <button class="btn btn-sm btn-outline" onclick="viewStudent('${student.id}')" title="Lihat Detail">
                    <i class="fa-solid fa-eye"></i>
                </button>
                 <button class="btn btn-sm btn-outline" onclick="editStudent('${student.id}')" title="Edit">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteStudent('${student.id}')" title="Hapus">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

// Search Listener
searchInput.addEventListener('input', (e) => {
    renderTable(e.target.value);
});

// Delete
window.deleteStudent = (id) => {
    if (currentUserRole === 'viewer') {
        Swal.fire('Akses Ditolak', 'Viewer tidak dapat menghapus data.', 'warning');
        return;
    }
    Swal.fire({
        title: 'Apakah anda yakin?',
        text: "Data yang dihapus tidak dapat dikembalikan!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Ya, hapus!',
        cancelButtonText: 'Batal'
    }).then((result) => {
        if (result.isConfirmed) {
            students = students.filter(s => s.id !== id);
            saveAndRender();
            Swal.fire('Terhapus!', 'Data siswa telah dihapus.', 'success');
        }
    });
};

// Edit
window.editStudent = (id) => {
    if (currentUserRole === 'viewer') {
        Swal.fire('Akses Ditolak', 'Viewer tidak dapat mengedit data.', 'warning');
        return;
    }
    const student = students.find(s => s.id === id);
    if (!student) return;

    // Populate form
    document.getElementById('student-id').value = student.id;
    document.getElementById('nama').value = student.nama;
    document.getElementById('tempat_lahir').value = student.tempat;

    // Flatpickr specific set
    const datePicker = document.querySelector("#tanggal_lahir")._flatpickr;
    datePicker.setDate(student.tanggal);

    document.getElementById('umur').value = student.umur;
    document.getElementById('kelas').value = student.kelas;
    document.getElementById('jurusan').value = student.jurusan;
    document.getElementById('alamat').value = student.alamat;
    document.getElementById('biaya_daftar').value = formatCurrencyInput((student.biaya || 150000).toString());
    document.getElementById('uang_diterima').value = formatCurrencyInput((student.uang_diterima || 0).toString());

    calculateBalance(); // Update status display

    isEditing = true;
    currentEditId = id;

    navigateTo('add-student');
    pageHeader.innerText = 'Edit Data Siswa';
};



// View Detail State
let currentDetailId = null;

window.viewStudent = (id) => {
    const student = students.find(s => s.id === id);
    if (!student) return;

    currentDetailId = id;

    // Populate Detail View
    document.getElementById('detail-nama').innerText = student.nama;
    document.getElementById('detail-tempat').innerText = student.tempat;

    const dateObj = new Date(student.tanggal);
    const dateStr = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    document.getElementById('detail-tanggal').innerText = dateStr;

    document.getElementById('detail-umur').innerText = student.umur;
    document.getElementById('detail-alamat').innerText = student.alamat;

    document.getElementById('detail-kelas').innerText = student.kelas;
    document.getElementById('detail-jurusan').innerText = student.jurusan;

    const tglDaftar = new Date(student.tanggal_daftar || Date.now());
    document.getElementById('detail-tgl-daftar').innerText = tglDaftar.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    // Payment Info
    document.getElementById('detail-biaya').innerText = formatRupiah(student.biaya || 0);
    document.getElementById('detail-bayar').innerText = formatRupiah(student.uang_diterima || 0);

    const balance = (student.uang_diterima || 0) - (student.biaya || 0);
    const statusEl = document.getElementById('detail-status');

    if (balance >= 0) {
        statusEl.innerHTML = `<span class="badge" style="background: rgba(0, 184, 148, 0.1); color: var(--primary-color);">LUNAS</span>`;
        if (balance > 0) statusEl.innerHTML += ` <small>(Kembalian: ${formatRupiah(balance)})</small>`;
    } else {
        statusEl.innerHTML = `<span class="badge" style="background: rgba(239, 71, 111, 0.1); color: #ef476f;">BELUM LUNAS</span> <small>(Kurang: ${formatRupiah(Math.abs(balance))})</small>`;
    }

    navigateTo('student-detail');
    pageHeader.innerText = 'Detail Siswa';
};

function formatDate(dateString) {
    if (!dateString) return '-';
    const dateObj = new Date(dateString);
    return dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

window.editStudentFromDetail = () => {
    if (currentDetailId) editStudent(currentDetailId);
};

window.printStudentFromDetail = () => {
    if (currentDetailId) printStudent(currentDetailId);
};

// Clear All Data
window.clearAllData = () => {
    Swal.fire({
        title: 'Hapus SEMUA Data?',
        text: "Tindakan ini akan menghapus seluruh database siswa di browser ini.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Ya, Reset Factory',
        cancelButtonText: 'Batal'
    }).then((result) => {
        if (result.isConfirmed) {
            students = [];
            saveAndRender();
            Swal.fire('Reset!', 'Database telah dikosongkan.', 'success');
        }
    });
};

/* =========================================
   DASHBOARD FUNCTIONS
   ========================================= */
function updateDashboard() {
    // 1. Counters
    totalStudentsEl.innerText = students.length;

    const uniqueMajors = [...new Set(students.map(s => s.jurusan))].filter(Boolean);
    totalMajorsEl.innerText = uniqueMajors.length;

    const uniqueClasses = [...new Set(students.map(s => s.kelas))].filter(Boolean);
    totalClassesEl.innerText = uniqueClasses.length;

    const totalRevenue = students.reduce((sum, s) => sum + (Number(s.uang_diterima) || 0), 0);
    totalFeesEl.innerText = formatRupiah(totalRevenue);

    // 2. Distributions (Simple Textual/Bars)
    renderDistribution('kelas', classDistEl);
    renderDistribution('jurusan', majorDistEl);
}

function renderDistribution(key, element) {
    if (students.length === 0) {
        element.innerHTML = '<p class="empty-state">Belum ada data.</p>';
        return;
    }

    const counts = {};
    students.forEach(s => {
        const val = s[key] || 'Tidak diketahui';
        counts[val] = (counts[val] || 0) + 1;
    });

    let html = '<div class="dist-list">';
    for (const [label, count] of Object.entries(counts)) {
        const pct = Math.round((count / students.length) * 100);
        html += `
            <div class="dist-item">
                <div class="dist-info">
                    <span>${label}</span>
                    <span>${count} Siswa (${pct}%)</span>
                </div>
                <div class="dist-bar-bg">
                    <div class="dist-bar-fill" style="width: ${pct}%"></div>
                </div>
            </div>
        `;
    }
    html += '</div>';
    element.innerHTML = html;
}

function formatRupiah(number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(number);
}

/* =========================================
   PDF EXPORT
   ========================================= */
window.printStudent = (id) => {
    const student = students.find(s => s.id === id);
    if (!student) return;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Header
    doc.setFontSize(18);
    doc.text(APP_NAME, 105, 20, { align: 'center' });
    doc.setFontSize(12);
    doc.text("Bukti Pendaftaran Siswa Baru", 105, 30, { align: 'center' });
    doc.line(20, 35, 190, 35);

    // Content
    let y = 50;
    const lineHeight = 10;
    const leftX = 30;
    const valX = 80;

    doc.setFontSize(11);

    const addRow = (label, value) => {
        doc.text(label, leftX, y);
        doc.text(": " + value, valX, y);
        y += lineHeight;
    };

    addRow("No. Pendaftaran", student.id);
    addRow("Nama Lengkap", student.nama);
    addRow("Tempat, Tgl Lahir", `${student.tempat}, ${student.tanggal}`);
    addRow("Umur", student.umur);
    addRow("Kelas", student.kelas);
    addRow("Jurusan", student.jurusan);
    addRow("Alamat", student.alamat);

    doc.line(leftX, y, 190, y); y += 5; // Separator

    addRow("Biaya Pendaftaran", formatRupiah(student.biaya));
    addRow("Uang Diterima", formatRupiah(student.uang_diterima));

    const kembalian = (student.uang_diterima || 0) - (student.biaya || 0);
    const statusBayar = kembalian >= 0 ? "LUNAS" : "BELUM LUNAS";

    addRow("Status Pembayaran", statusBayar);
    if (kembalian < 0) {
        addRow("Kekurangan", formatRupiah(Math.abs(kembalian)));
    } else {
        addRow("Kembalian", formatRupiah(kembalian));
    }

    // Footer
    y += 20;
    doc.line(20, y, 190, y);
    doc.setFontSize(9);
    doc.text("Dicetak pada: " + new Date().toLocaleString('id-ID'), 105, y + 10, { align: 'center' });

    // Save
    doc.save(`Bukti_Pendaftaran_${student.nama.replace(/\s+/g, '_')}.pdf`);
};

// Authentication State
let currentUserRole = 'admin'; // 'admin' or 'viewer'

// Login Functions
window.showAdminLogin = () => {
    document.getElementById('admin-password-input').style.display = 'block';
    document.getElementById('admin-pass').focus();

    // Add enter key listener
    document.getElementById('admin-pass').onkeyup = function (e) {
        if (e.key === 'Enter') checkAdminPassword();
    }
};

window.checkAdminPassword = () => {
    const pass = document.getElementById('admin-pass').value;
    if (pass === '123') {
        loginSuccess('admin');
    } else {
        Swal.fire('Error', 'Password salah!', 'error');
    }
};

window.loginAsViewer = () => {
    loginSuccess('viewer');
};

function loginSuccess(role) {
    currentUserRole = role;
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('main-app').style.display = 'block';

    // Update Sidebar Role Name
    const roleNameEl = document.getElementById('sidebar-user-role');
    if (roleNameEl) {
        roleNameEl.innerText = role === 'viewer' ? 'Viewer' : 'Admin';
    }

    // Apply Role Classes
    if (role === 'viewer') {
        document.body.classList.add('role-viewer');
        Swal.fire({
            icon: 'info',
            title: 'Mode Viewer',
            text: 'Anda masuk sebagai Viewer. Anda hanya dapat melihat data.',
            timer: 2000,
            showConfirmButton: false
        });
    } else {
        document.body.classList.remove('role-viewer');
    }

    // Refresh table to apply permissions
    renderTable();
}

/* Additional CSS injection for dynamic bars */
const style = document.createElement('style');
style.textContent = `
    .dist-list { display: flex; flex-direction: column; gap: 10px; }
    .dist-bar-bg { height: 8px; background: #eee; border-radius: 4px; overflow: hidden; margin-top: 5px; }
    .dist-bar-fill { height: 100%; background: var(--primary-color); border-radius: 4px; }
    .dist-info { display: flex; justify-content: space-between; font-size: 0.85rem; }
    .badge { padding: 4px 8px; background: rgba(0, 184, 148, 0.1); color: var(--primary-color); border-radius: 4px; font-weight: 500; font-size: 0.8rem;}
`;
document.head.appendChild(style);

const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src', 'pages');
const utilsDir = path.join(__dirname, 'src', 'utils');

const processFile = (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  // Add imports if needed
  const needsToast = content.includes('alert(');
  const needsSwal = content.includes('window.confirm(');

  if (needsToast || needsSwal) {
    if (needsToast && !content.includes('import toast')) {
      content = "import toast from 'react-hot-toast';\n" + content;
    }
    if (needsSwal && !content.includes('import Swal')) {
      content = "import Swal from 'sweetalert2';\n" + content;
    }

    // Replace alerts
    // pattern: alert("something") or alert('something') or alert(error.message)
    content = content.replace(/alert\((.*?)\);/g, (match, p1) => {
      // If p1 is a simple string, we use toast.error
      // If it contains "Lưu", "Tạo", maybe success? The alerts here are mostly errors
      if (p1.toLowerCase().includes('success') || p1.toLowerCase().includes('thành công')) {
         return `toast.success(${p1});`;
      }
      return `toast.error(${p1});`;
    });

    // Replace confirms
    // pattern: if (window.confirm('Bạn có chắc muốn xóa...?')) {
    // pattern: if (!window.confirm('...')) return;
    content = content.replace(/if\s*\(\!window\.confirm\((.*?)\)\)\s*return;/g, 
      (match, p1) => {
        return `const result = await Swal.fire({
      title: ${p1},
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (!result.isConfirmed) return;`;
      });

    content = content.replace(/if\s*\(window\.confirm\((.*?)\)\)\s*\{/g, 
      (match, p1) => {
        return `const result = await Swal.fire({
      title: ${p1},
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy'
    });
    if (result.isConfirmed) {`;
      });

    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${filePath}`);
  }
};

const walkSync = (dir) => {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkSync(fullPath);
    } else if (fullPath.endsWith('.jsx') || fullPath.endsWith('.js')) {
      processFile(fullPath);
    }
  }
};

walkSync(srcDir);
walkSync(utilsDir);
console.log('Done.');

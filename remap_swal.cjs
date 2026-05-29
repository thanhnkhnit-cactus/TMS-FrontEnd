const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src', 'pages');

const processFile = (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  if (content.includes("import Swal from 'sweetalert2';")) {
    content = content.replace("import Swal from 'sweetalert2';", "import Swal from '../utils/swal';");
    
    // Also remove the explicit colors from Swal.fire calls to let Tailwind take over
    content = content.replace(/confirmButtonColor:\s*['"][^'"]+['"],\s*/g, '');
    content = content.replace(/cancelButtonColor:\s*['"][^'"]+['"],\s*/g, '');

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
console.log('Done mapping custom swal.');

const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src', 'pages');

const processFile = (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  const originalContent = content;

  // 1. Header of the page (Title + buttons)
  content = content.replace(/className="flex justify-between items-center mb-6"/g, 'className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6"');

  // 2. Search container
  content = content.replace(/className="flex gap-2 mb-6"/g, 'className="flex flex-col sm:flex-row gap-2 mb-6"');
  
  // Search container specifically in Trips.jsx or TripManagement
  content = content.replace(/className="flex flex-wrap gap-2 mb-6"/g, 'className="flex flex-col sm:flex-row flex-wrap gap-2 mb-6"');

  // 3. Inputs and selects in search container
  content = content.replace(/w-1\/3/g, 'w-full sm:w-1/3');
  content = content.replace(/w-48/g, 'w-full sm:w-48');
  content = content.replace(/w-64/g, 'w-full sm:w-64');

  // 4. Form grids in Modals
  content = content.replace(/grid grid-cols-2/g, 'grid grid-cols-1 md:grid-cols-2');
  content = content.replace(/grid grid-cols-3/g, 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3');

  // 5. Tables formatting
  // Avoid replacing if it already has whitespace-nowrap
  if (!content.includes('whitespace-nowrap') && content.includes('<table')) {
    content = content.replace(/<table className="(.*?)">/g, (match, classes) => {
      if (!classes.includes('whitespace-nowrap')) {
        return `<table className="${classes} whitespace-nowrap">`;
      }
      return match;
    });
  }

  // Handle specific tables without className mapping easily
  if (!content.includes('whitespace-nowrap') && content.includes('border-collapse')) {
     content = content.replace(/border-collapse/g, 'border-collapse whitespace-nowrap');
  }

  if (content !== originalContent) {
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
console.log('Done running responsive formatting.');

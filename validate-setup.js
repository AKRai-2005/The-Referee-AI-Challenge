const fs = require('fs');
const path = require('path');

console.log('🔍 Validating The Refree project setup...\n');

// Check required files
const requiredFiles = [
  'package.json',
  'tsconfig.json',
  'jest.config.js',
  '.eslintrc.js',
  '.gitignore',
  'README.md',
  'src/types/index.ts',
  'server/index.ts',
  'server/types/interfaces.ts',
  'server/tsconfig.json',
  'database/schema.sql',
  'database/migrate.js',
  'database/seed.js',
  'tests/setup.ts',
  '.env.example'
];

let allFilesExist = true;

console.log('📁 Checking required files:');
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - MISSING`);
    allFilesExist = false;
  }
});

// Check directory structure
const requiredDirs = [
  'src',
  'src/types',
  'server',
  'server/types',
  'database',
  'tests'
];

console.log('\n📂 Checking directory structure:');
requiredDirs.forEach(dir => {
  if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
    console.log(`✅ ${dir}/`);
  } else {
    console.log(`❌ ${dir}/ - MISSING`);
    allFilesExist = false;
  }
});

// Validate package.json
console.log('\n📦 Validating package.json:');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  const requiredScripts = ['dev', 'build', 'test', 'lint', 'type-check', 'db:migrate', 'db:seed'];
  requiredScripts.forEach(script => {
    if (packageJson.scripts && packageJson.scripts[script]) {
      console.log(`✅ Script: ${script}`);
    } else {
      console.log(`❌ Script: ${script} - MISSING`);
      allFilesExist = false;
    }
  });

  const requiredDeps = ['express', 'pg', 'cors', 'dotenv', 'fast-check'];
  requiredDeps.forEach(dep => {
    if (packageJson.dependencies && packageJson.dependencies[dep]) {
      console.log(`✅ Dependency: ${dep}`);
    } else {
      console.log(`❌ Dependency: ${dep} - MISSING`);
    }
  });

  const requiredDevDeps = ['typescript', '@types/node', '@types/express', 'jest', 'ts-jest'];
  requiredDevDeps.forEach(dep => {
    if (packageJson.devDependencies && packageJson.devDependencies[dep]) {
      console.log(`✅ Dev Dependency: ${dep}`);
    } else {
      console.log(`❌ Dev Dependency: ${dep} - MISSING`);
    }
  });

} catch (error) {
  console.log(`❌ Error reading package.json: ${error.message}`);
  allFilesExist = false;
}

// Validate TypeScript interfaces
console.log('\n🔧 Validating TypeScript interfaces:');
try {
  const typesContent = fs.readFileSync('src/types/index.ts', 'utf8');
  
  const requiredTypes = [
    'CloudProvider',
    'ServiceCategory', 
    'ScoringWeights',
    'ServiceScores',
    'CloudService',
    'ScoringConfiguration',
    'ComparisonResult'
  ];

  requiredTypes.forEach(type => {
    if (typesContent.includes(`interface ${type}`) || typesContent.includes(`type ${type}`)) {
      console.log(`✅ Type: ${type}`);
    } else {
      console.log(`❌ Type: ${type} - MISSING`);
      allFilesExist = false;
    }
  });

} catch (error) {
  console.log(`❌ Error reading types file: ${error.message}`);
  allFilesExist = false;
}

// Validate database schema
console.log('\n🗄️  Validating database schema:');
try {
  const schemaContent = fs.readFileSync('database/schema.sql', 'utf8');
  
  const requiredTables = ['services', 'scoring_configurations', 'comparison_results'];
  requiredTables.forEach(table => {
    if (schemaContent.includes(`CREATE TABLE IF NOT EXISTS ${table}`)) {
      console.log(`✅ Table: ${table}`);
    } else {
      console.log(`❌ Table: ${table} - MISSING`);
      allFilesExist = false;
    }
  });

} catch (error) {
  console.log(`❌ Error reading schema file: ${error.message}`);
  allFilesExist = false;
}

// Final result
console.log('\n' + '='.repeat(50));
if (allFilesExist) {
  console.log('🎉 Project setup validation PASSED!');
  console.log('✅ All required files and structure are in place');
  console.log('📝 Next steps:');
  console.log('   1. Run: npm install (when network is available)');
  console.log('   2. Set up .env file from .env.example');
  console.log('   3. Set up PostgreSQL database');
  console.log('   4. Run: npm run db:migrate');
  console.log('   5. Run: npm run db:seed');
  console.log('   6. Run: npm run dev');
} else {
  console.log('❌ Project setup validation FAILED!');
  console.log('🔧 Please fix the missing files/configurations above');
  process.exit(1);
}

console.log('='.repeat(50));
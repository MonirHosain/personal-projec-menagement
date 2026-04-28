const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function ensureFolder(baseDir) {
  const structuredPaths = [
    path.join(baseDir, 'data'),
    path.join(baseDir, 'data', 'projects'),
    path.join(baseDir, 'data', 'finance'),
    path.join(baseDir, 'data', 'farm'),
    path.join(baseDir, 'data', 'construction'),
    path.join(baseDir, 'data', 'shop')
  ];

  structuredPaths.forEach((folder) => {
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
  });
}

function createDb(userDataPath) {
  ensureFolder(userDataPath);
  const dbPath = path.join(userDataPath, 'data', 'life_manager.db');
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      startDate TEXT,
      status TEXT DEFAULT 'Active',
      notes TEXT DEFAULT '',
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS finance_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER,
      type TEXT CHECK(type IN ('income','expense')) NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      source TEXT,
      note TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(projectId) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS cattle_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER,
      cattleCount INTEGER,
      feedCost REAL,
      medicineCost REAL,
      growthNote TEXT,
      saleAmount REAL DEFAULT 0,
      date TEXT NOT NULL,
      FOREIGN KEY(projectId) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS fish_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER,
      pondInfo TEXT,
      fishType TEXT,
      feedCost REAL,
      harvestAmount REAL DEFAULT 0,
      estimatedProfit REAL DEFAULT 0,
      date TEXT NOT NULL,
      FOREIGN KEY(projectId) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS construction_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER,
      budget REAL,
      materialCost REAL,
      laborCost REAL,
      timeline TEXT,
      contractor TEXT,
      date TEXT NOT NULL,
      FOREIGN KEY(projectId) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS shop_products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER,
      name TEXT NOT NULL,
      stockQty INTEGER DEFAULT 0,
      buyPrice REAL DEFAULT 0,
      sellPrice REAL DEFAULT 0,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(projectId) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS shop_sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER,
      productId INTEGER,
      qty INTEGER,
      totalAmount REAL,
      date TEXT NOT NULL,
      FOREIGN KEY(projectId) REFERENCES projects(id),
      FOREIGN KEY(productId) REFERENCES shop_products(id)
    );
  `);

  return db;
}

module.exports = { createDb };

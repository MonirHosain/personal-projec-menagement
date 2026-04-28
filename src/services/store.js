function makeStore(db) {
  const queries = {
    getProjects: db.prepare('SELECT * FROM projects ORDER BY id DESC'),
    addProject: db.prepare(`
      INSERT INTO projects (name, category, description, startDate, status, notes)
      VALUES (@name, @category, @description, @startDate, @status, @notes)
    `),
    importProject: db.prepare(`
      INSERT INTO projects (id, name, category, description, startDate, status, notes, createdAt)
      VALUES (@id, @name, @category, @description, @startDate, @status, @notes, COALESCE(@createdAt, CURRENT_TIMESTAMP))
    `),
    updateProject: db.prepare(`
      UPDATE projects
      SET name=@name, category=@category, description=@description, startDate=@startDate, status=@status, notes=@notes
      WHERE id=@id
    `),

    addFinance: db.prepare(`
      INSERT INTO finance_entries (projectId, type, amount, date, source, note)
      VALUES (@projectId, @type, @amount, @date, @source, @note)
    `),
    importFinance: db.prepare(`
      INSERT INTO finance_entries (id, projectId, type, amount, date, source, note, createdAt)
      VALUES (@id, @projectId, @type, @amount, @date, @source, @note, COALESCE(@createdAt, CURRENT_TIMESTAMP))
    `),
    getFinance: db.prepare(`
      SELECT f.*, p.name as projectName
      FROM finance_entries f
      LEFT JOIN projects p ON f.projectId = p.id
      ORDER BY date DESC, f.id DESC
    `),

    addCattle: db.prepare(`
      INSERT INTO cattle_records (projectId, cattleCount, feedCost, medicineCost, growthNote, saleAmount, date)
      VALUES (@projectId, @cattleCount, @feedCost, @medicineCost, @growthNote, @saleAmount, @date)
    `),
    importCattle: db.prepare(`
      INSERT INTO cattle_records (id, projectId, cattleCount, feedCost, medicineCost, growthNote, saleAmount, date)
      VALUES (@id, @projectId, @cattleCount, @feedCost, @medicineCost, @growthNote, @saleAmount, @date)
    `),
    getCattle: db.prepare('SELECT * FROM cattle_records ORDER BY date DESC, id DESC'),

    addFish: db.prepare(`
      INSERT INTO fish_records (projectId, pondInfo, fishType, feedCost, harvestAmount, estimatedProfit, date)
      VALUES (@projectId, @pondInfo, @fishType, @feedCost, @harvestAmount, @estimatedProfit, @date)
    `),
    importFish: db.prepare(`
      INSERT INTO fish_records (id, projectId, pondInfo, fishType, feedCost, harvestAmount, estimatedProfit, date)
      VALUES (@id, @projectId, @pondInfo, @fishType, @feedCost, @harvestAmount, @estimatedProfit, @date)
    `),
    getFish: db.prepare('SELECT * FROM fish_records ORDER BY date DESC, id DESC'),

    addConstruction: db.prepare(`
      INSERT INTO construction_records (projectId, budget, materialCost, laborCost, timeline, contractor, date)
      VALUES (@projectId, @budget, @materialCost, @laborCost, @timeline, @contractor, @date)
    `),
    importConstruction: db.prepare(`
      INSERT INTO construction_records (id, projectId, budget, materialCost, laborCost, timeline, contractor, date)
      VALUES (@id, @projectId, @budget, @materialCost, @laborCost, @timeline, @contractor, @date)
    `),
    getConstruction: db.prepare('SELECT * FROM construction_records ORDER BY date DESC, id DESC'),

    addProduct: db.prepare(`
      INSERT INTO shop_products (projectId, name, stockQty, buyPrice, sellPrice)
      VALUES (@projectId, @name, @stockQty, @buyPrice, @sellPrice)
    `),
    importProduct: db.prepare(`
      INSERT INTO shop_products (id, projectId, name, stockQty, buyPrice, sellPrice, updatedAt)
      VALUES (@id, @projectId, @name, @stockQty, @buyPrice, @sellPrice, COALESCE(@updatedAt, CURRENT_TIMESTAMP))
    `),
    getProducts: db.prepare('SELECT * FROM shop_products ORDER BY id DESC'),

    addSale: db.prepare(`
      INSERT INTO shop_sales (projectId, productId, qty, totalAmount, date)
      VALUES (@projectId, @productId, @qty, @totalAmount, @date)
    `),
    importSale: db.prepare(`
      INSERT INTO shop_sales (id, projectId, productId, qty, totalAmount, date)
      VALUES (@id, @projectId, @productId, @qty, @totalAmount, @date)
    `),
    getSales: db.prepare(`
      SELECT s.*, p.name as productName
      FROM shop_sales s
      LEFT JOIN shop_products p ON s.productId = p.id
      ORDER BY s.date DESC, s.id DESC
    `)
  };

  const run = (stmt, payload) => stmt.run(payload);
  const all = (stmt, payload = {}) => stmt.all(payload);

  return {
    getProjects: () => all(queries.getProjects),
    addProject: (project) => run(queries.addProject, project),
    updateProject: (project) => run(queries.updateProject, project),

    addFinance: (entry) => run(queries.addFinance, entry),
    getFinance: () => all(queries.getFinance),

    addCattle: (item) => run(queries.addCattle, item),
    getCattle: () => all(queries.getCattle),

    addFish: (item) => run(queries.addFish, item),
    getFish: () => all(queries.getFish),

    addConstruction: (item) => run(queries.addConstruction, item),
    getConstruction: () => all(queries.getConstruction),

    addProduct: (item) => run(queries.addProduct, item),
    getProducts: () => all(queries.getProducts),

    addSale: (item) => run(queries.addSale, item),
    getSales: () => all(queries.getSales),

    getDashboard() {
      const finance = all(queries.getFinance);
      const income = finance.filter((f) => f.type === 'income').reduce((a, c) => a + c.amount, 0);
      const expense = finance.filter((f) => f.type === 'expense').reduce((a, c) => a + c.amount, 0);

      const projectSummary = db.prepare(`
        SELECT p.id, p.name,
          COALESCE(SUM(CASE WHEN f.type='income' THEN f.amount END),0) as income,
          COALESCE(SUM(CASE WHEN f.type='expense' THEN f.amount END),0) as expense
        FROM projects p
        LEFT JOIN finance_entries f ON p.id=f.projectId
        GROUP BY p.id, p.name
        ORDER BY p.id DESC
      `).all();

      return {
        totals: {
          income,
          expense,
          balance: income - expense
        },
        recentFinance: finance.slice(0, 8),
        projectSummary
      };
    },

    exportAll() {
      return {
        projects: this.getProjects(),
        finance_entries: this.getFinance(),
        cattle_records: this.getCattle(),
        fish_records: this.getFish(),
        construction_records: this.getConstruction(),
        shop_products: this.getProducts(),
        shop_sales: this.getSales()
      };
    },

    importAll(payload) {
      const tx = db.transaction(() => {
        db.exec(`
          DELETE FROM finance_entries;
          DELETE FROM cattle_records;
          DELETE FROM fish_records;
          DELETE FROM construction_records;
          DELETE FROM shop_sales;
          DELETE FROM shop_products;
          DELETE FROM projects;
        `);

        payload.projects?.forEach((r) => queries.importProject.run(r));
        payload.finance_entries?.forEach((r) => queries.importFinance.run(r));
        payload.cattle_records?.forEach((r) => queries.importCattle.run(r));
        payload.fish_records?.forEach((r) => queries.importFish.run(r));
        payload.construction_records?.forEach((r) => queries.importConstruction.run(r));
        payload.shop_products?.forEach((r) => queries.importProduct.run(r));
        payload.shop_sales?.forEach((r) => queries.importSale.run(r));
      });
      tx();
    }
  };
}

module.exports = { makeStore };

/**
 * Interactive E2E smoke test using Playwright core + system Edge (no browser download).
 * Requires: backend on 24763 + frontend dev server on 5173 (or set LTT_WEB_BASE).
 * Usage: node scripts/e2e-playwright.js
 */
'use strict';

const path = require('path');
const assert = require('assert/strict');
const { chromium } = require(path.join(__dirname, '..', 'frontend', 'node_modules', 'playwright-core'));

const BASE = process.env.LTT_WEB_BASE || 'http://localhost:5173';
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

(async () => {
    const browser = await chromium.launch({ executablePath: EDGE, headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('pageerror', (err) => consoleErrors.push('PAGEERROR: ' + err.message));
    page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push('CONSOLE: ' + msg.text().slice(0, 200));
    });

    const steps = [];
    async function step(name, fn) {
        try {
            await fn();
            steps.push(name);
            console.log('PASS', name);
        } catch (err) {
            console.error('FAIL', name, '-', err.message);
            try {
                await page.screenshot({ path: path.join(__dirname, '..', 'docs', 'e2e-failure.png') });
            } catch (e) { /* ignore */ }
            throw err;
        }
    }

    try {
        await step('Dashboard loads with real data', async () => {
            await page.goto(BASE + '/#/dashboard', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.class-board-item', { timeout: 15000 });
            await page.waitForSelector('.timeline-item');
            const text = await page.locator('#root').innerText();
            assert.ok(text.includes('仪表盘'));
            assert.ok(text.includes('5 项目') || (await page.locator('.class-board-item').count()) >= 1);
        });

        await step('Logs filter, table and timeline views', async () => {
            await page.goto(BASE + '/#/logs', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.data-table tbody tr', { timeout: 15000 });
            const rowsBefore = await page.locator('.data-table tbody tr').count();
            assert.ok(rowsBefore > 0);
            await page.locator('select.input').first().selectOption('SPR');
            await page.locator('button:has-text("查询")').click();
            await page.waitForTimeout(600);
            const filteredText = await page.locator('.data-table tbody').innerText();
            assert.ok(filteredText.includes('散步'), 'filtered logs should contain SPR log');
            await page.locator('.segmented button:has-text("Timeline")').click();
            await page.waitForSelector('.logs-timeline-row');
            assert.ok((await page.locator('.logs-timeline-row').count()) > 0);
        });

        await step('LogEditor loads, saves and opens import confirm', async () => {
            await page.goto(BASE + '/#/logEditor/2015-08-01', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.ace_editor', { timeout: 15000 });
            await page.waitForTimeout(600);
            const text = await page.locator('.ace_content').innerText();
            assert.ok(text.includes('编写API文档'), 'Ace should load log content');
            await page.locator('button:has-text("保存")').click();
            await page.waitForSelector('.toast', { timeout: 5000 });
            assert.ok((await page.locator('.toast').innerText()).includes('日志已保存'));
            await page.locator('button:has-text("导入数据库")').click();
            await page.waitForSelector('.modal');
            assert.ok((await page.locator('.modal').innerText()).includes('导入'));
            await page.locator('.modal-footer button:has-text("取消")').click();
        });

        await step('Goals create and delete via UI', async () => {
            await page.goto(BASE + '/#/goals', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.goal-card', { timeout: 15000 });
            await page.locator('button:has-text("新建目标")').click();
            await page.waitForSelector('.modal');
            const nameInput = page.locator('.modal .form-stack input.input').first();
            const goalName = 'E2E Temp Goal ' + Date.now();
            await nameInput.fill(goalName);
            await page.locator('.modal-footer button:has-text("保存")').click();
            await page.waitForSelector('.toast', { timeout: 5000 });
            await page.waitForSelector(`.goal-card:has-text("${goalName}")`, { timeout: 5000 });
            const card = page.locator(`.goal-card:has-text("${goalName}")`);
            await card.locator('.icon-btn.danger').click();
            await page.waitForSelector('.modal .btn-danger');
            await page.locator('.modal .btn-danger').click();
            await page.waitForTimeout(800);
            assert.equal(await page.locator(`.goal-card:has-text("${goalName}")`).count(), 0);
        });

        await step('Tasks render, switch tabs and open edit modal', async () => {
            await page.goto(BASE + '/#/tasks', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.task-card-row', { timeout: 15000 });
            await page.locator('.segmented button:has-text("已完成")').click();
            await page.waitForTimeout(500);
            await page.locator('.segmented button:has-text("进行中")').click();
            await page.waitForSelector('.task-card-row');
            await page.locator('.task-card-actions .icon-btn').nth(1).click();
            await page.waitForSelector('.modal');
            assert.ok((await page.locator('.modal').innerText()).includes('编辑任务'));
            await page.locator('.modal-footer button:has-text("取消")').click();
        });

        await step('Projects open detail modal', async () => {
            await page.goto(BASE + '/#/projects', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.project-card', { timeout: 15000 });
            await page.locator('.project-card').first().click();
            await page.waitForSelector('.modal');
            assert.ok((await page.locator('.modal').innerText()).includes('项目详情'));
            await page.keyboard.press('Escape');
        });

        await step('Settings tabs render', async () => {
            await page.goto(BASE + '/#/settings', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.settings-body', { timeout: 15000 });
            await page.locator('.tabs .tab-btn:has-text("精力设置")').click();
            await page.waitForSelector('.settings-section');
            await page.locator('.tabs .tab-btn:has-text("分类设置")').click();
            await page.waitForSelector('.class-edit-row');
            assert.ok((await page.locator('.class-edit-row').count()) >= 1);
        });

        await step('Reports subpages render', async () => {
            await page.goto(BASE + '/#/reports/overview', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.reports-sidebar', { timeout: 15000 });
            for (const label of ['今日', '周报', '标签', '项目', '关系', '分类', '年度']) {
                await page.locator(`.reports-nav-item:has-text("${label}")`).click();
                await page.waitForTimeout(250);
            }
            assert.ok((await page.locator('.reports-main').innerText()).length > 0);
        });

        await step('404 page renders', async () => {
            await page.goto(BASE + '/#/this-route-does-not-exist', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('.page-header');
            const notFoundText = await page.locator('#root').innerText();
            assert.ok(notFoundText.includes('页面不存在') || notFoundText.includes('does not exist'));
        });

        assert.deepEqual(consoleErrors, [], 'console errors: ' + consoleErrors.join(' | '));
        console.log(`\nE2E PASSED: ${steps.length} steps, 0 console errors`);
    } finally {
        await browser.close();
    }
})().catch((err) => {
    console.error(err);
    process.exit(1);
});

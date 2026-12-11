import { expect, test } from "@playwright/test";

test("practice fills the available width as the sidebar and screen change", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/interview/practice/?question=q-042");
  const card = page.locator("#question-q-042");
  const answer = card.getByRole("heading", { name: "Luyện trả lời" });
  const followUp = card.getByRole("heading", { name: "Hỏi sâu thêm" });
  await expect(followUp).toBeVisible();
  const width = () => card.evaluate(el => el.getBoundingClientRect().width);
  const checkFit = async () => {
    await expect.poll(() => page.evaluate(() => {
      const main = document.querySelector("main")!;
      const { paddingLeft, paddingRight } = getComputedStyle(main);
      const available = document.documentElement.clientWidth - main.parentElement!.getBoundingClientRect().left
        - parseFloat(getComputedStyle(main.parentElement!).paddingLeft) - parseFloat(paddingLeft) - parseFloat(paddingRight);
      return Math.max(...Array.from(main.querySelectorAll("article, nav, [aria-label='Buổi học']"), el =>
        Math.abs(el.getBoundingClientRect().width - available)));
    })).toBeLessThan(2);
    await expect.poll(() => page.getByRole("navigation", { name: "Mức độ ôn tập" }).evaluate(nav =>
      Array.from(nav.children).every(button => button.clientWidth >= nav.clientWidth * 0.30)
    )).toBe(true);
  };
  await checkFit();
  const expanded = await width();
  await page.getByTitle("Thu gọn thanh bên (Ctrl+B)").click();
  await expect.poll(width).toBeGreaterThan(expanded + 220);
  await checkFit();
  await page.setViewportSize({ width: 2560, height: 1440 });
  await checkFit();
  await expect.poll(width).toBeGreaterThan(2300);
  const left = await answer.boundingBox();
  expect((await followUp.boundingBox())!.x).toBeGreaterThan(left!.x + 900);
  await page.setViewportSize({ width: 768, height: 1024 });
  await checkFit();
  await expect.poll(async () => (await followUp.boundingBox())!.y - (await answer.boundingBox())!.y).toBeGreaterThan(50);
  for (const mobile of [390, 360]) {
    await page.setViewportSize({ width: mobile, height: 840 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(mobile);
    await checkFit();
  }
});

test("practice is separate from the bank and remembers an open answer on mobile", async ({ page }) => {
  await page.goto("/interview/?edit=true");
  await expect(page.locator("main")).not.toContainText("22 buổi");
  await expect(page.getByRole("button", { name: "Junior (Cơ bản)" })).toBeVisible();
  const practice = page.getByRole("link", { name: "Java · 110 câu, 22 buổi" });
  await practice.click();
  await expect(practice).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "Phỏng vấn Java & Microservices" })).not.toHaveAttribute("aria-current", "page");
  const cards = page.locator("article[id^='question-']");
  await expect(cards).toHaveCount(5);
  await expect(cards.first()).toHaveId("question-q-042");
  await page.getByRole("button", { name: "Buổi tiếp theo" }).click();
  await expect(cards.first()).toHaveId("question-q-087");
  await page.goBack();
  await expect(cards.first()).toHaveId("question-q-042");
  await page.getByRole("button", { name: /P1 · Đào sâu/ }).click();
  await expect(cards.first()).toHaveId("question-q-049");
  await page.getByRole("button", { name: /P2 · Điểm cộng/ }).click();
  await expect(cards.first()).toHaveId("question-q-017");
  await page.getByLabel("Chọn buổi học").selectOption({ label: "Buổi 22 · Thực hành viết mã" });
  await expect(cards.first()).toHaveId("question-q-519");
  await cards.last().getByRole("heading").click();
  await expect(page).toHaveURL(/lesson=22&question=q-529/);
  await page.reload();
  await expect(cards.last().getByText(/Lỗi dễ mắc/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Buổi tiếp theo" })).toBeDisabled();
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 840 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("a mark in practice appears in the original bank", async ({ page }) => {
  await page.route("**/api/auth/session", route => route.fulfill({ json: {
    ok: true, user: { id: "e2e-student", name: "Student", email: "student@example.test", role: "user" },
  } }));
  await page.goto("/interview/practice/?question=q-042");
  const card = page.locator("#question-q-042");
  const mark = card.getByRole("button", { name: "Đã hiểu", exact: true });
  await expect(page.getByRole("button", { name: "Mở menu tài khoản" })).toBeVisible();
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await card.getByRole("link", { name: "Xem giải thích trong kho câu hỏi" }).click();
  await expect(page).toHaveURL(/interview\/?\?questionId=q-042/);
  await expect(card.getByRole("button", { name: "Đã hiểu", exact: true })).toBeVisible();
  await expect(card).not.toContainText("Luyện trả lời");
});

import { expect, test } from "@playwright/test";

test("Java plan moves between levels, persists and expands answers on mobile", async ({ page }) => {
  await page.goto("/interview/?edit=true");
  await page.getByRole("button", { name: /P0 · Nền tảng/ }).click();
  const cards = page.locator("article[id^='question-']");
  await expect(cards).toHaveCount(5);
  await expect(cards.first()).toHaveId("question-q-042");
  await page.getByRole("button", { name: "Buổi tiếp theo" }).click();
  await expect(cards.first()).toHaveId("question-q-087");
  await page.getByRole("button", { name: /P1 · Đào sâu/ }).click();
  await expect(cards.first()).toHaveId("question-q-049");
  await page.getByRole("button", { name: /P2 · Điểm cộng/ }).click();
  await expect(cards.first()).toHaveId("question-q-017");
  await page.getByLabel("Chọn buổi học").selectOption("lesson-22");
  await expect(page).toHaveURL(/view=lesson-22/);
  await page.reload();
  await expect(cards.first()).toHaveId("question-q-519");
  await expect(page.getByRole("button", { name: "Buổi tiếp theo" })).toBeDisabled();
  await cards.last().getByRole("button", { name: "Xem đáp án chi tiết" }).first().click();
  await expect(cards.last().getByText(/Lỗi dễ mắc/).first()).toBeVisible();
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 840 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("starter sessions keep four questions on reload and fit narrow screens", async ({ page }) => {
  await page.goto("/interview/?edit=true");
  await page.getByRole("button", { name: /Java và giỏ hàng/ }).click();
  await expect(page).toHaveURL(/view=java/);
  await page.reload();
  const cards = page.locator("article[id^='question-']");
  await expect(cards).toHaveCount(4);
  await expect(cards.first()).toHaveId("question-q-067");
  await expect(page.getByText("Hỏi sâu thêm")).toHaveCount(0);
  await cards.first().getByRole("button", { name: "Xem đáp án chi tiết" }).first().click();
  await expect(cards.first().getByText("Hỏi sâu thêm")).toBeVisible();
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 840 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.getByRole("button", { name: "Trở về kho câu hỏi" }).click();
  await expect(cards).toHaveCount(15);
});

test("interview filter survives leaving for a course, reloading and resetting", async ({ page }) => {
  await page.goto("/interview/");
  const junior = page.getByRole("button", { name: "Junior (Cơ bản)" });
  await junior.click();
  await expect(page).toHaveURL(/difficulty=junior/);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("interview_view_state_v1"))).toContain("difficulty=junior");

  await page.getByRole("link", { name: "Tất cả khóa học" }).click();
  await expect(page).toHaveURL(/\/courses\/?$/);
  await page.getByRole("link", { name: "Phỏng vấn Java & Microservices" }).click();
  await expect(junior).toHaveClass(/(?:^|\s)bg-emerald-500(?:\s|$)/);
  await expect(page).toHaveURL(/difficulty=junior/);

  await page.reload();
  await expect(junior).toHaveClass(/(?:^|\s)bg-emerald-500(?:\s|$)/);

  await page.goto("/interview/?difficulty=senior");
  await expect(page.getByRole("button", { name: "Senior (Nâng cao)" })).toHaveClass(/(?:^|\s)bg-rose-500(?:\s|$)/);
  await page.getByRole("button", { name: "Đặt lại bộ lọc" }).click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("interview_view_state_v1"))).toBeNull();

  await page.getByRole("link", { name: "Tất cả khóa học" }).click();
  await page.getByRole("link", { name: "Phỏng vấn Java & Microservices" }).click();
  await expect(page).not.toHaveURL(/difficulty=/);
  await expect(junior).not.toHaveClass(/(?:^|\s)bg-emerald-500(?:\s|$)/);
});

test("Back and Forward restore explicitly selected interview difficulty", async ({ page }) => {
  await page.goto("/interview/?difficulty=junior");
  await expect(page.getByRole("button", { name: "Junior (Cơ bản)" })).toHaveClass(/(?:^|\s)bg-emerald-500(?:\s|$)/);
  await page.goto("/courses/");
  await page.goto("/interview/?difficulty=middle");
  await expect(page.getByRole("button", { name: "Middle (Trung cấp)" })).toHaveClass(/(?:^|\s)bg-amber-500(?:\s|$)/);

  await page.goBack();
  await expect(page).toHaveURL(/\/courses\/?$/);
  await page.goBack();
  await expect(page.getByRole("button", { name: "Junior (Cơ bản)" })).toHaveClass(/(?:^|\s)bg-emerald-500(?:\s|$)/);
  // Wait for the intermediate page before traversing the next history entry.
  await page.goForward();
  await expect(page).toHaveURL(/\/courses\/?$/);
  await page.goForward();
  await expect(page.getByRole("button", { name: "Middle (Trung cấp)" })).toHaveClass(/(?:^|\s)bg-amber-500(?:\s|$)/);
});

test("supports Fresher, Priority P1, and Learning Path view mode", async ({ page }) => {
  await page.goto("/interview/");
  await page.getByRole("button", { name: "Lộ trình học (Fresher → Junior)" }).click();
  await expect(page).toHaveURL(/view=path/);
  await expect(page.getByText("Lộ trình ôn tập theo Chủ đề & Mức độ P1")).toBeVisible();

  await page.getByRole("button", { name: /Ôn P1/i }).first().click();
  await expect(page).toHaveURL(/priority=p1/);
  await expect(page.locator("article[id^='question-']").first()).toBeVisible();
});

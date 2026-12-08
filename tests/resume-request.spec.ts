import { test, expect } from '@playwright/test'

/**
 * Download CV harus lewat izin: pengunjung request → admin approve → tombol download aktif
 * di browser yang sama. Link file CV tidak boleh ada di HTML sebelum di-approve.
 */
test('resume download requires admin approval', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000)
  await page.addInitScript(() => sessionStorage.setItem('has_loaded_intro', 'true'))
  // Mock profile yang punya CV
  await context.addCookies([
    {
      name: 'mock_profile',
      value: JSON.stringify({ name: 'Test User', headline: 'Tester', about_me: 'About', resume_url: '/mock-resume.pdf' }),
      url: baseURL!,
    },
  ])

  await page.goto('/')
  const requestBtn = page.getByRole('button', { name: 'Request Resume (CV)' })
  await expect(requestBtn).toBeVisible({ timeout: 30000 })
  expect(await page.content()).not.toContain('mock-resume.pdf')

  await requestBtn.click()
  await page.fill('#resume-name', 'Recruiter Test')
  await page.fill('#resume-email', 'recruiter@example.com')
  await page.fill('#resume-purpose', 'Hiring for a data role')
  await page.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByRole('heading', { name: 'Request sent' })).toBeVisible({ timeout: 15000 })
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText('Waiting for Approval', { exact: true })).toBeVisible()

  // Admin approve
  await page.goto('/login')
  await page.fill('input[name="email"]', 'admin@portfolio.test')
  await page.fill('input[name="password"]', 'test-password-123')
  await page.click('button[type="submit"]')
  await page.waitForURL('**/admin**', { timeout: 45000 })
  await page.goto('/admin/resume-requests')
  await expect(page.getByText('Recruiter Test')).toBeVisible({ timeout: 20000 })
  await page.getByRole('button', { name: 'Approve' }).first().click()
  await expect(page.getByText('approved', { exact: true }).first()).toBeVisible({ timeout: 15000 })

  // Pengunjung (browser yang sama) sekarang bisa download
  await page.goto('/')
  const download = page.getByRole('link', { name: 'Download Resume (CV)' })
  await expect(download).toBeVisible({ timeout: 20000 })
  await expect(download).toHaveAttribute('href', '/mock-resume.pdf')
})

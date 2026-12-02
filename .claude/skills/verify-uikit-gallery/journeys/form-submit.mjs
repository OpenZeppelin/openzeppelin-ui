/**
 * Feature: forms (form-validate, form-submit). See features/forms.md.
 * Run: node .claude/skills/verify-uikit-gallery/scripts/gallery.mjs run \
 *        .claude/skills/verify-uikit-gallery/journeys/form-submit.mjs
 */
export default async function formSubmit({ page, expect, gallery, step, capture }) {
  await gallery.open();

  step('Open Component Gallery > Forms > Form');
  await gallery.goTo('Form', { category: 'Forms' });
  const demo = gallery.section('Form');
  const username = demo.getByRole('textbox', { name: 'Username' });
  const email = demo.getByRole('textbox', { name: 'Email' });
  const submit = demo.getByRole('button', { name: 'Submit', exact: true });
  await expect(submit).toBeDisabled();
  await capture('empty-form', { locator: demo });

  step('Type a 2-character username and a malformed email');
  await username.fill('ab');
  await email.fill('not-an-email');
  await expect(demo.getByText('Username must be at least 3 characters')).toBeVisible();
  await expect(demo.getByText('Invalid email address')).toBeVisible();
  await expect(submit).toBeDisabled();
  await capture('validation-errors', { locator: demo });

  step('Correct both fields and pick "Stellar" in the Network select');
  await username.fill('alice');
  await email.fill('alice@example.com');
  await demo.getByRole('combobox', { name: 'Network' }).click();
  await page.getByRole('option', { name: 'Stellar' }).click();
  await expect(demo.getByText('Username must be at least 3 characters')).toHaveCount(0);
  await expect(demo.getByText('Invalid email address')).toHaveCount(0);
  await expect(submit).toBeEnabled();
  await capture('valid-form', { locator: demo });

  step('Click Submit and read the "Submitted Data" block');
  await submit.click();
  await expect(demo.getByRole('heading', { level: 3, name: 'Submitted Data' })).toBeVisible();
  const submitted = demo
    .locator('div')
    .filter({ has: page.getByRole('heading', { level: 3, name: 'Submitted Data' }) })
    .last();
  await expect(submitted).toContainText('"username": "alice"');
  await expect(submitted).toContainText('"email": "alice@example.com"');
  await expect(submitted).toContainText('"network": "stellar"');
  await capture('submitted-data', { locator: submitted });
}

Feature: Authentication gates
  As a signed-out visitor
  I want protected pages to send me to sign-in
  So that my progress stays private

  Scenario: Signed-out visit to Learn redirects to sign-in
    Given I am signed out
    When I visit "/learn"
    Then I should be redirected to the sign-in page

  Scenario: Signed-out visit to Billing redirects to sign-in
    Given I am signed out
    When I visit "/billing"
    Then I should be redirected to the sign-in page

  Scenario: Sign-in page shows the Clerk form
    Given I am signed out
    When I visit "/sign-in"
    Then I should see the sign-in form

  Scenario: Sign-up page shows the Clerk form
    Given I am signed out
    When I visit "/sign-up"
    Then I should see the sign-up form

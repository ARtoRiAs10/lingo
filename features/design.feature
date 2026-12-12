Feature: Design system and error pages
  As a visitor
  I want polished design-system and not-found pages
  So that every corner of the product feels finished

  Scenario: Design system gallery renders primitives
    Given I am on the home page
    When I visit "/design-system"
    Then I should see "Design system"
    When I open the "Surfaces" tab
    Then I should see "Progress & input"

  Scenario: Unknown route sends a signed-out visitor to sign-in
    Given I am signed out
    When I visit "/no-such-page-xyz"
    Then I should be redirected to the sign-in page

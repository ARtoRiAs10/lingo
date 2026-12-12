Feature: Landing page and pricing
  As a visitor
  I want to understand Lingo's value and pricing
  So that I can decide to sign up

  Scenario: Visitor sees the hero and language marquee
    Given I am on the home page
    Then I should see "Learn a language to fluency"
    And I should see "Spanish"
    And I should see "27 languages"

  Scenario: Visitor switches pricing between yearly and monthly
    Given I am on the home page
    Then the price should show "₹2,999"
    When I click the "Monthly" pricing toggle
    Then the price should show "₹499"

  Scenario: Visitor expands the FAQ
    Given I am on the home page
    When I expand the FAQ "How does Pro billing work?"
    Then I should see "auto-renewing until you cancel at period end"

Feature: Legal pages required for Razorpay onboarding
  As a visitor or merchant reviewer
  I want public legal pages
  So that I can verify policies before paying

  Scenario Outline: Legal page is public
    Given I am on the home page
    When I visit "<path>"
    Then I should see "<heading>"

    Examples:
      | path              | heading          |
      | /privacy          | Privacy Policy   |
      | /terms            | Terms of Service |
      | /refund-policy    | Refund Policy    |

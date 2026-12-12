@auth
Feature: Signed-in learner completes a lesson
  As a signed-in learner
  I want to answer challenges and see feedback
  So that I earn XP and keep my streak

  Scenario: Learner answers every challenge correctly
    Given I am a signed-in learner with an active course
    When I open the learn page
    Then I should see the learning path
    When I open the first lesson
    When I answer every challenge correctly
    Then I should see the lesson completion celebration

Feature: Sign in
  As a registered customer
  I want to sign in to the shop
  So that I can manage my orders and messages

  @smoke
  Scenario: Customer signs in with valid credentials
    Given I am a registered customer
    When I sign in with my email and password
    Then I am on my account page

  Scenario: Customer cannot sign in with a wrong password
    Given I am a registered customer
    When I sign in with a wrong password
    Then I see the login error "Invalid email or password"
    And I am still on the sign in page

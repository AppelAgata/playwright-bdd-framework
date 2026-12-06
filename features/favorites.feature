Feature: Favorites
  As a customer
  I want to mark products as favorites
  So that I can find them again later

  Scenario: Customer adds a product to favorites
    Given I am a registered customer
    When I add "Combination Pliers" to my favorites
    Then "Combination Pliers" is listed in my favorites

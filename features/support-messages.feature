@multi-session
Feature: Customer support messages
  Customer and admin work in separate browser sessions at the same time.

  Background:
    Given I am a registered customer
    And I have sent a support message "Where is my order?"

  Scenario: Admin reply is visible in the customer's thread
    When the admin replies "Your order is on its way" to my message
    Then I see the reply "Your order is on its way" in my message thread

  Scenario: Customer reply is visible to the admin
    When I reply "Thanks, I will wait for it" in my message thread
    Then the admin sees the reply "Thanks, I will wait for it" in the thread

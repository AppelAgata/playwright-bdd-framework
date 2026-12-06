@multi-session
Feature: Ordering
  A customer places an order in the shop and an admin processes it
  in a separate session.

  Background:
    Given I am a registered customer

  Scenario: Customer buys a product and the admin ships the order
    Given I have a product that is in stock in my cart
    When I check out paying with "Cash on Delivery"
    Then I see the order confirmation with an invoice number
    And the order is listed in my invoices
    When the admin changes the status of my order to "SHIPPED"
    Then my order has the status "SHIPPED"

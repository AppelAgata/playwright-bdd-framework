Feature: Guest checkout
  As a visitor without an account
  I want to place an order as a guest
  So that I don't have to register to buy one tool

  Scenario: Visitor buys a product as a guest
    Given a visitor has "Combination Pliers" in the cart
    When I check out as a guest paying with "Cash on Delivery"
    Then I see the order confirmation with an invoice number

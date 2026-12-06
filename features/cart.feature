Feature: Shopping cart
  As a visitor
  I want to change what is in my cart
  So that I pay for exactly what I need

  Background:
    Given a visitor has a product that is in stock in the cart

  Scenario: Changing the quantity updates the line total and the cart total
    When I change the quantity of that product to 3
    Then the line total of that product is 3 times its unit price
    And the cart total equals the sum of the line totals minus the eco discount
    And the cart badge shows 3 items

  Scenario: Removing the only product empties the cart
    When I remove that product from the cart
    Then the cart is empty

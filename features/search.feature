Feature: Product search
  As a visitor
  I want to search the catalogue by name
  So that I quickly find the tool I need

  Background:
    Given I am on the shop home page

  @smoke
  Scenario Outline: Search shows only products matching "<term>"
    When I search for "<term>"
    Then I see at least one product
    And every product shown contains "<term>" in its name

    Examples:
      | term   |
      | Pliers |
      | Hammer |
      | Saw    |

  Scenario: Search without matches shows no products
    When I search for "Lightsaber"
    Then I see no products

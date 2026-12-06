Feature: Sorting and filtering the catalogue
  As a visitor
  I want to sort and filter products
  So that I can compare tools quickly

  Background:
    Given I am on the shop home page

  Scenario Outline: Sort products by <sort>
    When I sort the products by "<sort>"
    Then the products are ordered by <field> <direction>

    Examples:
      | sort               | field | direction  |
      | Name (A - Z)       | name  | ascending  |
      | Name (Z - A)       | name  | descending |
      | Price (Low - High) | price | ascending  |
      | Price (High - Low) | price | descending |

  Scenario: Filter products by category
    When I filter the products by the category "Hammer"
    Then I see at least one product
    And every product shown contains "Hammer" in its name

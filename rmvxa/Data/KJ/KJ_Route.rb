# encoding: utf-8
# KJ_Route.rb - 三条走法
module KJ
  module Route
    STAY = "stay"
    GO = "go"
    BOTH = "both"

    def self.valid?(route)
      route == STAY || route == GO || route == BOTH
    end

    def self.label(route)
      case route
      when STAY then "留"
      when GO then "走"
      when BOTH then "两头跑"
      else "未知"
      end
    end
  end
end

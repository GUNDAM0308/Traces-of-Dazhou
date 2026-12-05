# encoding: utf-8
# KJ_TimeCost.rb - 地点/动作的时间成本
module KJ
  module TimeCost
    def self.for_location(loc)
      (loc["walk_cost"] || 0).to_i
    end
  end
end

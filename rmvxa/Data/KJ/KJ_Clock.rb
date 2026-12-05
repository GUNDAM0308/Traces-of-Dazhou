# encoding: utf-8
# KJ_Clock.rb - 游戏内时钟，单位为分钟
module KJ
  class Clock
    attr_accessor :minute

    def initialize(minute)
      @minute = minute.to_i
    end

    def hhmm
      sprintf("%02d:%02d", @minute / 60, @minute % 60)
    end

    def advance(n = 1)
      @minute += n.to_i
    end

    def at_least?(m)
      @minute >= m
    end
  end
end

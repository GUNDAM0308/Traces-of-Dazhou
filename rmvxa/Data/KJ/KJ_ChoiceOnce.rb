# encoding: utf-8
# KJ_ChoiceOnce.rb - 一次选择的状态容器
module KJ
  class ChoiceOnce
    attr_reader :options, :chosen

    def initialize(choice)
      @options = choice["options"] || []
      @chosen = nil
    end

    def choose(id)
      @chosen = id
    end

    def chosen?
      !@chosen.nil?
    end
  end
end

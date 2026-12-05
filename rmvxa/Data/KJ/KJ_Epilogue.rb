# encoding: utf-8
# KJ_Epilogue.rb - 尾声文本，按记录数选择最后一句
module KJ
  module Epilogue
    def self.lines(story, route, record)
      base = story.lines("end_#{route}").dup
      n = record.count_negative
      tag = if n == 0
        "没有人记得你来过。"
      elsif n <= 2
        "有人记得你来过。"
      else
        "你的名字在三个地方同时出现。"
      end
      base << { "ch" => "narration", "t" => tag }
      base
    end
  end
end

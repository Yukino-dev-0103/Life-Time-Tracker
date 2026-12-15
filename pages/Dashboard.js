/**
 * @jsx React.DOM
 */

var React = require('react');
var Moment = require('moment');
var _ = require('lodash');
var PureRenderMixin = require('react/addons').addons.PureRenderMixin;
var ReactBootStrap = require('react-bootstrap');
var TabbedArea = ReactBootStrap.TabbedArea;
var TabPane = ReactBootStrap.TabPane;
var numeral = require('numeral');
var Router = require('react-router');

/** Components */
var CalendarHeatMap = require('../components/charts/CalendarHeatMap');
var SleepPeriod = require('../components/charts/SleepPeriod');
var MonthCountDown = require('../components/charts/MonthCountDown');
var TaskList = require('../components/Task/TaskList');
var Task = require('../components/Task/Task');
var LoadingMask = require('../components/LoadingMask');
var Board = require('../components/Borad');
var LogClassPie = require('../components/LogClassPie');
var Settings = require('./Settings');
var VerticleTimeline = require('../components/VerticleTimeline');
var TodayGoal = require('../components/TodayGoal');
/** Utils */
var DataAPI = require('../utils/DataAPI');
var Util = require('../utils/Util');
var i18n = require('../utils/i18n');

/** Configs */
var config = require('../conf/config');

/**
 <div className="ltt_c-page-com">
                    <p className="ltt_c-page-title">Sleep Period</p>
                    <SleepPeriod title={i18n.t('dashboard.sleepTitle')}
                        url="/api/sleepPeriods"
                        start={new Moment().subtract(30, 'days').toDate()}
                        end={new Moment().toDate()}/>
                </div>
 */

var DATE_FORMAT = 'YYYY-MM-DD HH:mm:ss';


var Dashboard = React.createClass({

    mixins: [PureRenderMixin],

    render: function () {
        return (
            <div className="ltt_c-page ltt_c-page-dashboard">
                <Board/>
                <div className="Grid Grid--gutters">
                    <div className="Grid-cell u-2of3">
                        <div className="ltt_c-page-com">
                            <RecentActivity initialTab={'today'}/>
                        </div>
                        <div className="Grid Grid--gutters Grid--stretch">
                            <div className="Grid-cell u-2of3">
                                <div className="ltt_c-page-dashboard-com yesterdayGoals">
                                    <p className="ltt_c-page-title">{i18n.t('dashboard.yesterdayGoal')}</p>
                                    <TodayGoal date={new Moment().subtract(1, 'day').format(Util.DATE_FORMAT)}/>
                                </div>
                            </div>
                            <div className="Grid-cell u-1of3" ref="logClassPieContainer">
                                <LogClassPie type="classes" title={i18n.t('dashboard.classDistribution')} start={new Moment(Settings.get('startDate'))} end={new Moment()} compare={false} legend={true}/>
                            </div>
                        </div>
                        <div className="ltt_c-page-com">
                            <p className="ltt_c-page-title">{i18n.t('dashboard.sportHeatmap')}</p>
                            <CalendarHeatMap
                                getData={this.loadSportCalendar}
                                empty={i18n.t('dashboard.empty.noSport')}
                                filled={i18n.t('dashboard.filled.sport')}/>
                        </div>
                        <div className="ltt_c-page-com">
                            <p className="ltt_c-page-title">{i18n.t('dashboard.meditation')}</p>
                            <CalendarHeatMap
                                getData={this.loadMeditationCalendar}
                                empty={i18n.t('dashboard.empty.noMeditate')}
                                filled={i18n.t('dashboard.filled.meditate')}/>
                        </div>
                        <div className="ltt_c-page-com">
                            <p className="ltt_c-page-title">{i18n.t('dashboard.thinking')}</p>
                            <CalendarHeatMap
                                getData={this.loadThinkingCalendar}
                                empty={i18n.t('dashboard.empty.noThink')}
                                filled={i18n.t('dashboard.filled.think')}/>
                        </div>
                        <div className="Grid Grid--gutters Grid--stretch">
                            <div className="Grid-cell u-1of3">
                                <MonthCountDown height={250} padding={0}
                                    itemPadding={2} lifeYear={70} birthday={Settings.get('birthday')}/>
                            </div>
                            <div className="Grid-cell u-2of3">
                                <SleepPeriod title={i18n.t('dashboard.sleepTitle')}
                                    start={new Moment().subtract(31, 'days').toDate()}
                                    end={new Moment().subtract(1, 'days').toDate()}/>
                            </div>
                        </div>
                    </div>
                    <ActivityLogs className="Grid-cell u-1of3"/>
                </div>
            </div>
        );
    },


    loadSportCalendar: function () {
        return DataAPI.Log.load({
            sum: true,
            group: 'date.day',
            start: new Moment().startOf('month').subtract(1, 'year').toDate(),
            end: new Moment().endOf('month').toDate(),
            classes: 'SPR'
        }).then(function (data) {
            return data.map(function (item) {
                return {
                    date: item._id,
                    count: item.totalTime
                }
            });
        });
    },


    loadMeditationCalendar: function () {
        return DataAPI.Log.load({
            sum: true,
            group: 'date.day',
            start: new Moment().startOf('month').subtract(1, 'year').toDate(),
            end: new Moment().endOf('month').toDate(),
            tags: 'meditation'
        }).then(function (data) {
            return data.map(function (item) {
                return {
                    date: item._id,
                    count: item.totalTime
                }
            });
        });
    },

    loadThinkingCalendar: function () {
        return DataAPI.Log.load({
            sum: true,
            group: 'date.day',
            start: new Moment().startOf('month').subtract(1, 'year').toDate(),
            end: new Moment().endOf('month').toDate(),
            classes: 'TK'
        }).then(function (data) {
            return data.map(function (item) {
                return {
                    date: item._id,
                    count: item.totalTime
                }
            });
        });
    }

});

var ActivityLogs = React.createClass({

    getInitialState: function () {
        return {
            activityLoaded: false,
            activitys: []
        };
    },

    componentDidMount: function () {
        var that = this;
        this.loadActivities().then(function (activitys){
            that.setState({
                activitys: activitys,
                activityLoaded: true
            });
        });
    },

    render: function () {
        return <div className={"ltt_c-ActivityLogs " + (this.props.className || '')}>
            <VerticleTimeline activitys={this.state.activitys}/>
            <LoadingMask loaded={this.state.activityLoaded}/>
        </div>
    },

    loadActivities: function () {
        return DataAPI.Log.load({
            skip: 0,
            limit: 10,
            populate: true,
            sort: 'start:-1'
        }).then(function (logs) {
            var classConfigs = config.classes;
            return logs.map(function (log) {
                log.classes = log.classes.map(function (clsId) {
                    return classConfigs.filter(function (cls) {
                        return cls._id === clsId;
                    })[0] || clasId;
                });
                return log;
            })
        });
    }
});


var RecentActivity = React.createClass({

    mixins: [PureRenderMixin, Router.State, Router.Navigation],

    getInitialState: function () {
        return {
            currentTab: this.props.initialTab,
            loaded: false
        };
    },

    getDefaultProps: function () {
        return {
            initialTab: 'today'
        };
    },

    componentDidMount: function () {
        this.loadTask(this.props.initialTab);
    },

    render: function () {
        return (
            <div class="ltt_c-RecentActivity">
                <p className="ltt_c-page-title">{i18n.t('dashboard.recentActivity')}</p>
                <TabbedArea defaultActiveKey={this.props.initialTab} activeKey={this.state.currentTab} animation={false} onSelect={this.handleTabSelect}>
                    <TabPane eventKey="yesterday" tab={i18n.t('dashboard.tab.yesterday')}>
                        {this.renderPane('yesterday')}
                    </TabPane>
                    <TabPane eventKey="today" tab={i18n.t('dashboard.tab.today')}>
                        {this.renderPane('today')}
                    </TabPane>
                    <TabPane eventKey="weekly" tab={i18n.t('dashboard.tab.weekly')}>
                        {this.renderPane('weekly')}
                    </TabPane>
                    <TabPane eventKey="last_three_day" tab={i18n.t('dashboard.tab.lastThreeDay')}>
                        {this.renderPane('last_three_day')}
                    </TabPane>
                    <TabPane eventKey="last_seven_day" tab={i18n.t('dashboard.tab.lastSevenDays')}>
                        {this.renderPane('last_seven_day')}
                    </TabPane>
                    <TabPane eventKey="monthly" tab={i18n.t('dashboard.tab.monthly')}>
                        {this.renderPane('monthly')}
                    </TabPane>
                    <TabPane eventKey="last_month" tab={i18n.t('dashboard.tab.lastMonth')}>
                        {this.renderPane('last_month')}
                    </TabPane>
                    <LoadingMask loaded={this.state.loaded} />
                </TabbedArea>
            </div>
        );
    },

    renderPane: function (type) {
        var data = this.state[type + 'Task'];
        var that = this;
        return (
            <div className="ltt_c-RecentActivity-content">
               {this.renderButtonGroup(type)}
               <TaskList>
                    {!_.isEmpty(data) ? data.map(function (task) {
                        return <Task data={task}
                            onTitleClick={that.gotoTaskInProject.bind(that, task)}
                            key={task._id}/>
                    }) : <EmptyMsg/>}
                </TaskList>
            </div>
        );
    },

    gotoTaskInProject: function (task) {
        var url = Util.getUrlFromTask(task);
        if (url) {
            this.transitionTo(url);
        }
    },

    renderButtonGroup: function (type) {
        return (
            <div className="btn-group">
                <button className="btn btn-xs" onClick={this.loadDoing.bind(this, type)}>{i18n.t('dashboard.doing')}</button>
                <button className="btn btn-xs" onClick={this.loadDone.bind(this, type)}>{i18n.t('dashboard.done')}</button>
            </div>
        );
    },

    handleTabSelect: function (key) {
        this.setState({
            currentTab: key
        }, function () {
            this.loadTask(key);
        });
    },

    loadTask: function (type, params) {
        var that = this;
        this.setState({loaded: false});
        params = _.extend({status: 'doing', calculateTimeConsume: true, parent: 'null', populate: true}, params);
        _.extend(params, Util.toDate(type));
        DataAPI.Task.load(params).then(function (tasks) {
            var data = {loaded: true};
            data[ type + 'Task'] = tasks;
            that.setState(data);
        });
    },

    loadDoing: function (type) {
        this.loadTask(type, {status: 'doing'});
    },

    loadDone: function (type) {
        this.loadTask(type, {status: 'done'});
    }
});


var EmptyMsg = React.createClass({

    render: function () {
        return <div className="empty-task">{i18n.t('dashboard.noTask')}</div>
    }
});

module.exports = Dashboard;

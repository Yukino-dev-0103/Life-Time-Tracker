/**
 * @jsx React.DOM
 */

var React = require('react');
var i18n = require('../utils/i18n');
var Moment = require('moment');
var _ = require('lodash');
var PureRenderMixin = require('react/addons').addons.PureRenderMixin;
var ReactBootStrap = require('react-bootstrap');
var numeral = require('numeral');

var LoadingMask = require('../components/LoadingMask');
var DataAPI = require('../utils/DataAPI');
var Util = require('../utils/Util');


/**charts*/
var WordsCloud = require('../components/charts/WordsCloud');
var LogClassPie = require('../components/LogClassPie');
var RankBar = require('../components/RankBar');
var CalendarHeatMap = require('../components/charts/CalendarHeatMap');


var WakeAndSleep = require('../components/WakeAndSleep');
var Calculator = require('../components/Calculator');
var RecentActivities = require('../components/RecentActivities');
var SlidePanel = require('../components/SlidePanel');


var YearReport = React.createClass({

    getInitialState: function () {
        return {
            year: new Moment().subtract(1, 'year').year()
        };
    },

    render: function () {
        var year = this.state.year;
        var startOfYear = new Moment().year(year).startOf('year'),
            endOfYear = new Moment().year(year).endOf('year');
        return (
            <div className="ltt_c-report ltt_c-report-YearReport" onClick={this.onMainClick}>
                <h1 className="title">{i18n.t('year.title', {year: year})}</h1>
                <h2>{i18n.t('year.basicData')}</h2>
                <WakeAndSleep start={startOfYear} end={endOfYear}/>
                <h4>{i18n.t('year.classShare')}</h4>
                <div className="Grid Grid--gutters Grid--stretch">
                    <div className="Grid-cell u-1of2">
                        <LogClassPie type="classes"
                        title={i18n.t('year.classPie')}
                        backgroundColor="rgba(255, 255, 255, 0.1)"
                        start={startOfYear}
                        end={endOfYear}
                        compare={false}
                        legend={true}/>
                    </div>
                    <div className="Grid-cell u-1of2">
                        <RankBar className="chart"
                            type="classes"
                            backgroundColor="rgba(255, 255, 255, 0.1)"
                            params={{
                                start: startOfYear.toDate(),
                                end: endOfYear.toDate()
                            }}/>
                    </div>
                </div>
                <h4>{i18n.t('year.tagChart')}</h4>
                <YearTag year={year}/>
                <h5>{i18n.t('year.top30Tags')}</h5>
                <RankBar className="chart"
                    type="tags"
                    backgroundColor="rgba(255, 255, 255, 0.1)"
                    params={{
                        start: startOfYear.toDate(),
                        end: endOfYear.toDate(),
                        limit: 30
                    }}/>
                <h4>{i18n.t('year.top20Projects')}</h4>
                <RankBar className="chart"
                    type="project"
                    backgroundColor="rgba(255, 255, 255, 0.1)"
                    params={{
                        start: startOfYear.toDate(),
                        end: endOfYear.toDate(),
                        limit: 20
                    }}/>

                <h2>{i18n.t('year.relationships')}</h2>
                <pre>{i18n.t('year.relationshipsDesc', {year: year})}</pre>
                <RankBar className="chart"
                    type="peoples"
                    backgroundColor="rgba(255, 255, 255, 0.1)"
                    params={{
                        start: startOfYear.toDate(),
                        end: endOfYear.toDate(),
                    }}/>
                <div className="achievement">
                <h2>{i18n.t('year.achievements')}</h2>
                    <div>一共得到了<Calculator type="log.count"
                            params={{tags: '启发', start: startOfYear, end: endOfYear}}/>次启发，<span className="ltt-link" onClick={this.viewLogs.bind(this, {tags: '启发', start: startOfYear.toDate(), end: endOfYear.toDate()})}>点击查看那些启发</span></div>
                    <div>读了 <Calculator type="task.count"
                        params={{tags: 'rb', status: 'done', start: startOfYear, end: endOfYear, populate: false}}/>本书， 一共花了
                        <Calculator type="log.time"
                            params={{tags: 'rb', start: startOfYear, end: endOfYear}}/>
                        个小时</div>
                    <div>吃饭用了 <Calculator type="log.time"
                            params={{tags: '早餐,supper,lunch,聚餐', start: startOfYear, end: endOfYear}}/> </div>
                    <div>看了<Calculator type="task.count"
                            params={{start: startOfYear, end: endOfYear, projects: "OTD"}}/>个TED视频，花了 <Calculator type="log.time"
                            params={{projects: "OTD", start: startOfYear, end: endOfYear}}/>个小时</div>
                    <div>运动花了 <Calculator type="log.time" params={{classes: 'SPR', start: startOfYear, end: endOfYear}}/>
                        <CalendarHeatMap
                            style={{margin: "30px auto"}}
                            range={12}
                            start={startOfYear.toDate()}
                            getData={this.loadSportCalendar}
                            empty={i18n.t('dashboard.empty.noSport')}
                            filled={i18n.t('dashboard.filled.sport')}/>
                        <ul>
                            <li>健身: <Calculator type="log.time" params={{tags: '健身',classes: 'SPR', start: startOfYear, end: endOfYear}}/></li>
                            <li>跑步: <Calculator type="log.time" params={{tags: '跑步',classes: 'SPR', start: startOfYear, end: endOfYear}}/></li>
                            <li>短运: <Calculator type="log.time" params={{tags: '短运',classes: 'SPR', start: startOfYear, end: endOfYear}}/></li>
                        </ul>
                    </div>
                    <div>花了<Calculator type="log.time" params={{tags: '编程', start: startOfYear, end: endOfYear}}/>在编程上，bugfix时间是<Calculator type="log.time" params={{tags: 'bugfix', start: startOfYear, end: endOfYear}}/></div>
                    <div>创建了<Calculator type="task.count"
                        params={{start: startOfYear, end: endOfYear, populate: false}}/> 个task， 完成了<Calculator type="task.count"
                        params={{status: 'done', start: startOfYear, end: endOfYear, populate: false}}/>个</div>
                </div>
                <h2>{i18n.t('year.entertainment')}</h2>
                <pre>{i18n.t('year.entertainmentDesc')}</pre>
                <ul>
                    <li>电影: 看了<Calculator type="task.count" params={{status: 'done', projects: '看电影', start: startOfYear, end: endOfYear, populate: false}}/>部电影， 一共花了<Calculator type="log.time" params={{tags: 'movie', start: startOfYear, end: endOfYear}}/>，
                    认为是好电影的有<span className="ltt-link" onClick={this.viewLogs.bind(this, {projects: '看电影', tags:'好电影', start: startOfYear.toDate(), end: endOfYear.toDate()})}>
                        <Calculator type="task.count" params={{status: 'done', projects: '看电影', tags:'好电影', start: startOfYear, end: endOfYear, populate: false}}/>
                    </span>部</li>
                    <li>电视: <Calculator type="log.time" params={{tags: 'tv', start: startOfYear, end: endOfYear}}/>, 其中美剧花了 <Calculator type="log.time" params={{tags: '美剧', start: startOfYear, end: endOfYear}}/></li>
                </ul>
                <h2>{i18n.t('year.emotional')}</h2>
                <pre>{i18n.t('year.emotionalDesc')}</pre>
                 <ul>
                    <li>家庭: <Calculator type="log.time" params={{tags: '家庭', start: startOfYear, end: endOfYear}}/></li>
                    <li>恋爱: <Calculator type="log.time" params={{tags: '恋爱', start: startOfYear, end: endOfYear}}/></li>
                    <li>聚会: <Calculator type="log.time" params={{tags: '聚会', start: startOfYear, end: endOfYear}}/></li>
                </ul>热力图，还有其他那些类型的运动
                <SlidePanel className="recent-activities" ref="recentActivitiesSlidePanel"
                        open={false} openRight={true} onTransitionEnd={this.renderRecentActivities} afterClose={this.emptyRecentActivities}>
                        <div ref="recentActivitiesContainer" style={{height: "100%", overflow: "auto"}}></div>
                </SlidePanel>
            </div>
        );
    },

    renderRecentActivities: function () {
        var params = this.getLogParams();
        React.render(
            <RecentActivities key={JSON.stringify(params)} params={params} progress={false}/>,
            this.refs.recentActivitiesContainer.getDOMNode()
        );
    },

    openRecentActivities: function () {
        this.__recentActivitiesOpend = !this.__recentActivitiesOpend;
        this.refs.recentActivitiesSlidePanel.toggle({
            width: $(this.getDOMNode()).width() * 0.3
        });
    },

    closeRecentActivities: function () {
        this.__recentActivitiesOpend = false;
        this.refs.recentActivitiesSlidePanel.close();
    },

    emptyRecentActivities: function() {
        this.refs.recentActivitiesContainer.getDOMNode().innerHTML = '';
    },

    getLogParams: function () {
        return this.__params;
    },

    setLogParams: function (params) {
        this.__params = params;
    },

    viewLogs: function (params, e) {
        e.preventDefault();
        e.stopPropagation();
        if (!params) {return;}
        this.setLogParams(params);
        this.openRecentActivities();
    },

    onMainClick: function () {
        if (this.__recentActivitiesOpend) {
            this.closeRecentActivities();
        }
    },

    loadSportCalendar: function () {
        var year = this.state.year;
         return DataAPI.Log.load({
            sum: true,
            group: 'date.day',
            start: new Moment().year(year).startOf('year').toDate(),
            end: new Moment().year(year).endOf('year').toDate(),
            classes: 'SPR'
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


var YearTag = React.createClass({

    getInitialState: function () {
        return {
            tags: [],
            loaded: false
        };
    },

    render: function () {
        return <div className="tag-cloud">
            <WordsCloud words={this.adaptData(this.state.tags)}/>
            <LoadingMask loaded={this.state.loaded}/>
        </div>
    },

    componentDidMount: function () {
        this.loadTagData();
    },

    adaptData: function (tags) {
        return (tags || []).map(function (tag) {
            return {
                text: tag.label,
                size: tag.count
            };
        })
    },

    loadTagData: function () {
        var that = this;
        DataAPI.Stat.load({
            start: new Moment().year(this.props.year).startOf('year').format(Util.DATE_FORMAT),
            end: new Moment().year(this.props.year).endOf('year').format(Util.DATE_FORMAT)
        })
        .then(function (data) {
            that.setState({
                loaded: true,
                tags: data.tagTime
            });
        })
        .catch(function (err) {
            console.error(err.stack);
        });
    }
});



module.exports = YearReport;